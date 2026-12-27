/* Fink monetization providers — the real purchase and rewarded-ad adapters.
 *
 * The monetization core (`www/js/monetization.js`) is provider agnostic: it
 * only accepts a purchase that a provider has verified, and a rewarded
 * advertisement that a provider reported as completed. These adapters connect
 * the core to a real provider.
 *
 * Security notes:
 *   - the payment SECRET never reaches the browser; only the publishable
 *     public key is used here, and the server verifies the payment with its
 *     own secret;
 *   - a purchase is bound to a server-issued intent before the payment
 *     starts, so the server decides which hero the keys belong to;
 *   - an advertisement completion is only a claim: the Worker verifies the
 *     reward with its configured authority before any key is granted, so a
 *     forged or replayed client callback grants nothing.
 *
 * Every provider reports a failure when it is not configured. Nothing here
 * invents a successful transaction or a completed advertisement.
 */
(function (root) {
  "use strict";

  var PAYSTACK_SDK = "https://js.paystack.co/v2/inline.js";

  function loadScript(url, doc) {
    return new Promise(function (resolve, reject) {
      if (!url) { reject(new Error("no-script-url")); return; }
      var target = doc || (typeof document !== "undefined" ? document : null);
      if (!target) { reject(new Error("no-document")); return; }
      var existing = target.querySelector('script[data-fink-sdk="' + url + '"]');
      if (existing) {
        if (existing.getAttribute("data-fink-sdk-ready") === "true") { resolve(); return; }
        existing.addEventListener("load", function () { resolve(); }, {once: true});
        existing.addEventListener("error", function () { reject(new Error("sdk-load-failed")); }, {once: true});
        return;
      }
      var script = target.createElement("script");
      script.src = url;
      script.async = true;
      script.setAttribute("data-fink-sdk", url);
      script.addEventListener("load", function () {
        script.setAttribute("data-fink-sdk-ready", "true");
        resolve();
      }, {once: true});
      script.addEventListener("error", function () { reject(new Error("sdk-load-failed")); }, {once: true});
      target.head.appendChild(script);
    });
  }

  /* ---------------- Paystack (real money) ---------------- */

  /* createPaystackProvider({entitlementClient, publicKey, email, amountKobo})
   *
   * purchaseProduct  opens the hosted checkout and returns the provider
   *                   reference plus the intent the server issued for it.
   * verifyPurchase   asks the Worker to verify the payment with Paystack and
   *                   the server grants the entitlement on success. */
  function createPaystackProvider(options) {
    options = options || {};
    var client = options.entitlementClient;
    var publicKey = String(options.publicKey || "").trim();
    var email = String(options.email || "").trim();
    // The charged amount is the one the server issued with the intent. The
    // browser may not choose it: charging less would be refused by the
    // server, and charging more would take the customer's money for nothing.

    function configured() {
      return !!(client && client.configured && client.configured() && publicKey);
    }

    function purchaseProduct(product, context) {
      if (!configured()) return Promise.resolve(false);
      // The monetization core names the hero; the Worker identifies it by its
      // id, so the id is resolved here from the name when it is not supplied.
      var heroId = String((context && context.heroId) ||
        (options.heroIdFor && context ? options.heroIdFor(context.heroName) : "") || "").trim().toLowerCase();
      if (!heroId) return Promise.resolve({error: "hero-required"});
      var productId = (product && product.id) || client.productId;

      return Promise.resolve()
        // The Worker only binds an intent to a hero the player owns, so the
        // hero is registered with the Worker first.
        .then(function () {
          return client.registerHero({
            heroId: heroId,
            heroName: (context && context.heroName) || heroId,
            appearanceId: (context && context.appearanceId) || ""
          });
        })
        .then(function (registration) {
          if (!registration || registration.ok !== true) {
            return {error: (registration && registration.reason) || "hero-registration-failed"};
          }
          return client.createIntent(heroId, productId);
        })
        .then(function (intent) {
          if (!intent || intent.ok !== true || !intent.intentId) {
            return {error: (intent && intent.reason) || "intent-rejected"};
          }
          if (!Number(intent.amountKobo) || !Number(intent.keys)) {
            // Without the server's amount no checkout may start.
            return {error: "intent-amount-unavailable"};
          }
          return loadScript(PAYSTACK_SDK, options.document)
            .catch(function () { return {error: "sdk-load-failed"}; })
            .then(function (loaded) {
              if (loaded && loaded.error) return loaded;
              var Paystack = root.PaystackPop;
              if (!Paystack) return {error: "paystack-sdk-unavailable"};
              try { if (root.localStorage) root.localStorage.setItem("fink.pendingPurchase", JSON.stringify({intentId: intent.intentId, productId: productId, heroName: String(context && context.heroName || "")})); } catch (e) {}
              return new Promise(function (resolve) {
                var settled = false;
                function finish(value) { if (!settled) { settled = true; resolve(value); } }
                var transaction = new Paystack().newTransaction({
                  key: publicKey,
                  amount: Number(intent.amountKobo),
                  currency: String(intent.currency || "NGN"),
                  email: email || undefined,
                  metadata: {intentId: intent.intentId, productId: productId},
                  channels: ["card", "bank", "ussd", "qr"],
                  onSuccess: function (reference) {
                    try { if (root.localStorage) root.localStorage.setItem("fink.pendingPurchase", JSON.stringify({intentId: intent.intentId, productId: productId, heroName: String(context && context.heroName || ""), reference: String(reference || "")})); } catch (e) {}
                    finish({reference: String(reference || ""), intentId: intent.intentId,
                      productId: productId, keys: Number(intent.keys) || 0});
                  },
                  onCancel: function () { finish({error: "cancelled"}); },
                  onClose: function () { finish({error: "closed"}); }
                });
                if (typeof transaction.open === "function") transaction.open();
                else finish({error: "paystack-sdk-unavailable"});
              });
            });
        });
    }

    function verifyPurchase(purchase) {
      if (!configured()) return Promise.resolve({verified: false, reason: "not-configured"});
      if (!purchase || !purchase.reference || !purchase.intentId) {
        return Promise.resolve({verified: false, reason: "missing-reference"});
      }
      return Promise.resolve()
        .then(function () { return client.verifyWithIntent(purchase.intentId, purchase.reference); })
        .then(function (result) {
          if (!result || result.ok !== true) {
            return {verified: false, reason: (result && result.reason) || "verification-failed"};
          }
          // A replayed transaction is authoritative on the server. Treat it as
          // verified/idempotent: the allocation already exists server-side, so the
          // client must not credit a local wallet copy. granted:false prevents a
          // second credit.
          if (result.duplicate === true) {
            return {verified: true, reference: purchase.reference, keys: Number(result.keys) || 0, granted: false, duplicate: true, serverBacked: true};
          }
          if (result.granted === false) {
            return {verified: false, reason: "not-granted"};
          }
          return {verified: true, reference: purchase.reference, keys: Number(result.keys) || 0, granted: true, serverBacked: true};
        });
    }

    function recoverPurchase(purchase) {
      if (!configured()) return Promise.resolve({verified: false, reason: "not-configured"});
      if (!purchase || !purchase.reference) return Promise.resolve({verified: false, reason: "missing-reference"});
      return client.recoverPurchase(purchase.reference).then(function (result) {
        if (!result || result.ok !== true) {
          return {verified: false, reason: (result && result.reason) || "recovery-failed"};
        }
        return {verified: true, reference: result.reference, keys: Number(result.keys) || 0, granted: result.granted === true, duplicate: !!result.duplicate, serverBacked: true};
      });
    }

    return {
      name: "paystack",
      configured: configured,
      purchaseProduct: purchaseProduct,
      verifyPurchase: verifyPurchase,
      recoverPurchase: recoverPurchase
    };
  }

  /* ---------------- Rewarded advertisement ---------------- */

  /* createRewardedAdProvider({entitlementClient, adUnitId, loadAd})
   *
   * showRewardedAd asks the ad SDK for a rewarded slot, shows it, and waits
   * for the SDK's reward event. The event is only a CLAIM: the Worker
   * verifies the reward reference with its configured authority before any key
   * is granted, so a forged, duplicated or replayed callback grants nothing. */
  function createRewardedAdProvider(options) {
    options = options || {};
    var client = options.entitlementClient;
    var adUnitId = String(options.adUnitId || "").trim();

    function configured() {
      return !!(client && client.configured && client.configured() && adUnitId);
    }

    function showRewardedAd(context) {
      if (!configured()) return Promise.resolve(false);
      var heroId = String((context && context.heroId) || "").trim().toLowerCase();
      if (!heroId) return Promise.resolve({error: "hero-required"});

      return Promise.resolve()
        .then(function () { return options.showAd({adUnitId: adUnitId}); })
        .then(function (result) {
          if (!result || result === false) return {error: "ad-unavailable"};
          if (result.completed !== true) return {error: "ad-incomplete"};
          var reference = String(result.reference || "").trim();
          if (!reference) return {error: "missing-reference"};
          return client.claimRewardedAd(heroId, reference).then(function (claim) {
            if (!claim || claim.ok !== true) {
              return {error: (claim && claim.reason) || "claim-rejected", completed: true, reference: reference};
            }
            return {completed: true, reference: reference, granted: claim.granted === true, keys: Number(claim.keys) || 0};
          });
        });
    }

    return {
      name: "rewarded-ad",
      configured: configured,
      showRewardedAd: showRewardedAd
    };
  }

  /* ---------------- Google Publisher Tag rewarded advertisement ---------------- */

  /* createGoogleRewardedAdProvider({adUnitId, loadScript})
   *
   * The Google Publisher Tag serves the rewarded slot on the website. The
   * reward event is only a CLAIM: the reference it carries is checked by the
   * Worker's verification authority before any key is granted, so a forged or
   * replayed client event grants nothing. When the ad cannot be loaded or
   * shown, the promise resolves with an error and no claim is made. */
  /* A reward reference is only usable when it identifies one impression. */
  function isUniqueReference(reference) {
    var value = String(reference || "");
    // The ad unit path is identical for every impression of the same unit.
    if (/^\/[0-9]+\/[0-9]+$/.test(value)) return false;
    return value.length > 8;
  }

  function createGoogleRewardedAdProvider(options) {
    options = options || {};
    var adUnitId = String(options.adUnitId || "").trim();
    var GPT_URL = "https://securepubads.g.doubleclick.net/tag/js/gpt.js";
    var timeoutMs = Number(options.timeoutMs) || 120000;

    function configured() { return !!adUnitId; }

    function showAd() {
      return loadScript(GPT_URL, options.document)
        .catch(function () { return {error: "sdk-load-failed"}; })
        .then(function (loaded) {
          if (loaded && loaded.error) return loaded;
          var googletag = root.googletag;
          if (!googletag || !googletag.cmd) return {error: "gpt-unavailable"};
          return new Promise(function (resolve) {
            var settled = false;
            var timer = setTimeout(function () {
              if (settled) return;
              settled = true;
              resolve({error: "ad-timeout"});
            }, timeoutMs);
            function finish(value) {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              resolve(value);
            }
            googletag.cmd.push(function () {
              var slot = googletag.defineSlot(adUnitId, [300, 250], "fink-rewarded-ad");
              if (!slot) { finish({error: "ad-slot-unavailable"}); return; }
              // The Publisher Tag reports the ad unit, not a unique reward
              // reference for this impression. An ad unit path is the same
              // for every view, so it cannot identify a reward: the Worker
              // would treat the second view as a replay of the first. This
              // integration therefore fails closed until the provider issues a
              // unique, server-verifiable reward reference.
              googletag.pubads().addEventListener("rewardedSlotClosed", function (event) {
                if (!event || event.adPosition !== slot) return;
                finish({error: "ad-reference-unavailable"});
              });
              googletag.pubads().addEventListener("rewardedSlotHadReward", function (event) {
                if (!event || event.slot !== slot) return;
                var reference = event.reference || (event.ad && event.ad.getAdUnitPath ? event.ad.getAdUnitPath() : null);
                if (!reference || !isUniqueReference(reference)) {
                  finish({error: "ad-reference-unavailable"});
                  return;
                }
                finish({completed: true, reference: String(reference)});
              });
              googletag.pubads().setCentering(true);
              googletag.pubads().enableSingleRequest();
              googletag.display(slot);
            });
          });
        });
    }

    return {
      name: "google-rewarded-ad",
      configured: configured,
      showAd: showAd
    };
  }

  root.FinkMonetizationProviders = {
    createPaystackProvider: createPaystackProvider,
    createRewardedAdProvider: createRewardedAdProvider,
    createGoogleRewardedAdProvider: createGoogleRewardedAdProvider,
    loadScript: loadScript,
    paystackSdkUrl: PAYSTACK_SDK
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FinkMonetizationProviders;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
