(function(root) {
  "use strict";
  var STORAGE_KEY = "finkMonetizationState";
  var DAILY_REWARD_LIMIT = 15;
  var TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
  var SPONSOR_CAMPAIGNS = [
    {id: "plantain-crisps", sponsor: "Premier Food Processing", title: "Plantain Crisps", copy: "A golden, crunchy snack for every break.", url: ""},
    {id: "garri", sponsor: "Premier Food Processing", title: "Garri", copy: "Stock up on a trusted pantry favourite.", url: ""},
    {id: "fufu", sponsor: "Premier Food Processing", title: "Fufu", copy: "Simple, satisfying food for the family table.", url: ""},
    {id: "flowsnap", sponsor: "FlowSnap", title: "FlowSnap Downloader", copy: "Temporary sponsor preview — name and link coming soon.", url: ""}
  ];

  function dayKey(date) {
    var value = date || new Date();
    return [value.getFullYear(), value.getMonth() + 1, value.getDate()].join("-");
  }


  // Hidden offer catalogue. No purchase UI is enabled by this module.
  var PRODUCT_CATALOGUE = [
    {id: "rescue-keys-quick-refill-5", title: "Quick Refill",
     description: "5 Rescue Keys", priceNaira: 500, keys: 5, type: "consumable"}
  ];

  function createFinkMonetization(storage, provider, now, rewardsBoundary) {
    var recoveryInProgress = false;
    provider = provider || {};
    rewardsBoundary = rewardsBoundary ||
      root.FinkRewardsBoundary ||
      (typeof require === "function" ? require("./rewards-boundary.js") : null);
    function rewardStore() {
      return rewardsBoundary && typeof rewardsBoundary.create === "function"
        ? rewardsBoundary.create(storage) : null;
    }
    now = now || function() { return new Date(); };
    function defaults() {
      return {version: 2, eligibleGames: 0, interstitialDue: false, rewardedDay: dayKey(now()), rewardedCompleted: 0, rewardedClaims: {}, verifiedPurchases: {}, removeAds: false, consent: "unknown"};
    }
    function read() {
      var state;
      try { state = JSON.parse(storage.getItem(STORAGE_KEY)); } catch (error) {}
      if (!state || (state.version !== 1 && state.version !== 2)) state = defaults();
      if (state.version === 1) { state.version = 2; state.rewardedClaims = {}; state.consent = "unknown"; }
      state.rewardedClaims = state.rewardedClaims && typeof state.rewardedClaims === "object" ? state.rewardedClaims : {};
      state.verifiedPurchases = state.verifiedPurchases && typeof state.verifiedPurchases === "object" ? state.verifiedPurchases : {};
      state.consent = ["unknown", "limited", "personalized", "denied"].indexOf(state.consent) >= 0 ? state.consent : "unknown";
      if (state.rewardedDay !== dayKey(now())) {
        state.rewardedDay = dayKey(now());
        state.rewardedCompleted = 0;
        state.rewardedClaims = {};
      }
      return state;
    }
    function write(state) { try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) {} return state; }
    function completedGame(mode) {
      var state = read();
      if (mode === "simulated") return {eligible: false, state: state};
      if (!state.interstitialDue) {
        state.eligibleGames++;
        if (state.eligibleGames >= 5) { state.eligibleGames = 0; state.interstitialDue = true; }
      }
      return {eligible: true, state: write(state)};
    }
    function interstitialResult(shown) {
      var state = read();
      if (shown) state.interstitialDue = false;
      return write(state);
    }
    function rewardedRemaining() { return Math.max(0, DAILY_REWARD_LIMIT - read().rewardedCompleted); }
    function rewardedResult(completed) {
      var state = read();
      if (completed && state.rewardedCompleted < DAILY_REWARD_LIMIT) state.rewardedCompleted++;
      write(state);
      return {completed: completed === true, remaining: Math.max(0, DAILY_REWARD_LIMIT - state.rewardedCompleted)};
    }
    function recordRewardedAd(completed, reference) {
      var state = read(), claim = String(reference || "").trim();
      if (completed !== true) return {completed: false, granted: false, reason: "ad-incomplete", remaining: rewardedRemaining()};
      if (!claim) return {completed: true, granted: false, reason: "missing-reference", remaining: rewardedRemaining()};
      if (state.rewardedClaims[claim]) return {completed: true, granted: false, reason: "duplicate", remaining: rewardedRemaining()};
      if (state.rewardedCompleted >= DAILY_REWARD_LIMIT) return {completed: true, granted: false, reason: "daily-limit", remaining: 0};
      state.rewardedCompleted++;
      state.rewardedClaims[claim] = true;
      write(state);
      return {completed: true, granted: true, remaining: Math.max(0, DAILY_REWARD_LIMIT - state.rewardedCompleted)};
    }
    function consentStatus() { return read().consent; }
    function setConsent(value) {
      var state = read(), choice = String(value || "").toLowerCase();
      if (["unknown", "limited", "personalized", "denied"].indexOf(choice) < 0) return state;
      state.consent = choice;
      return write(state);
    }
    function adsAllowed() { return consentStatus() !== "denied"; }
    function removeAdsOwned() { return read().removeAds === true; }
    function providerSafeCall(callback) {
      try { return Promise.resolve(typeof callback === "function" ? callback() : false).catch(function() { return false; }); } catch (error) { return Promise.resolve(false); }
    }
    function setRemoveAds(owned) { var state = read(); state.removeAds = owned === true; return write(state); }

    // Provider hooks stay dormant until a real provider is configured.
    // A purchase is accepted only when the provider returns verified:true
    // and a stable transaction reference.
    function products() {
      return PRODUCT_CATALOGUE.map(function(item) {
        return {id: item.id, title: item.title, description: item.description,
          priceNaira: item.priceNaira, keys: item.keys, type: item.type};
      });
    }
    function product(productId) {
      return PRODUCT_CATALOGUE.filter(function(item) { return item.id === productId; })[0] || null;
    }
    function requestPurchase(productId, context) {
      var item = product(productId), options = context || {};
      var heroName = String(options.heroName || "").trim();
      if (!item) return Promise.resolve({ok: false, reason: "unknown-product"});
      if (!heroName) return Promise.resolve({ok: false, reason: "hero-required"});
      if (options.confirmed !== true)
        return Promise.resolve({ok: false, reason: "confirmation-required"});
      if (!provider || typeof provider.purchaseProduct !== "function")
        return Promise.resolve({ok: false, reason: "provider-unavailable"});
      if (typeof provider.verifyPurchase !== "function")
        return Promise.resolve({ok: false, reason: "verification-unavailable"});

      return Promise.resolve(providerSafeCall(function() {
        return provider.purchaseProduct(products().filter(function(p) {
          return p.id === item.id;
        })[0], {heroName: heroName, confirmed: true});
      })).then(function(purchase) {
        if (!purchase || purchase === false)
          return {ok: false, reason: "provider-error"};
        var reference = String(purchase.reference || "").trim();
        if (!reference) return {ok: false, reason: "missing-reference"};

        return Promise.resolve(providerSafeCall(function() {
          return provider.verifyPurchase(purchase, products().filter(function(p) {
            return p.id === item.id;
          })[0], {heroName: heroName});
        })).then(function(verification) {
          if (!verification || verification.verified !== true)
            return {ok: false, reason: "purchase-unverified"};
          if (String(verification.reference || "").trim() !== reference)
            return {ok: false, reason: "purchase-reference-mismatch"};

          // Persist the provider-verified product/reference before asking the
          // canonical wallet to credit it; the wallet independently checks it.
          var verifiedState = read();
          var alreadyVerified = verifiedState.verifiedPurchases[reference] === item.id;
          verifiedState.verifiedPurchases[reference] = item.id;
          write(verifiedState);
          if (read().verifiedPurchases[reference] !== item.id)
            return {ok: false, reason: "purchase-verification-persistence-failed"};

          var rewards = rewardStore();
          if (!rewards) return {ok: false, reason: "rewards-unavailable"};
          var entitlement = rewards.recordPurchaseEntitlement({
            verified: true, productId: item.id, reference: reference,
            heroName: heroName
          });
          if (!entitlement.ok && entitlement.reason !== "already-recorded")
            return {ok: false, reason: entitlement.reason || "entitlement-rejected"};
          var entitlementDuplicate = alreadyVerified || entitlement.reason === "already-recorded";

          // Server-backed verification means the authoritative allocation already
          // exists on the server (or is a verified duplicate). Crediting the local
          // canonical wallet as well would double-count once server allocations are
          // refreshed into available balance. Local/simulated providers (no server
          // grant signal) still require a local canonical grant.
          var serverBacked = verification.granted === true || verification.duplicate === true || verification.serverBacked === true;
          if (serverBacked) {
            try { storage.removeItem("fink.pendingPurchase"); } catch (e) {}
            return {
              ok: true, verified: true,
              granted: verification.granted === true && !entitlementDuplicate,
              duplicate: verification.duplicate === true || entitlementDuplicate,
              serverBacked: true,
              reason: (verification.granted === true && !entitlementDuplicate) ? "" : "duplicate-purchase",
              productId: item.id, reference: reference,
              heroName: heroName, keys: (verification.granted === true && !entitlementDuplicate) ? item.keys : 0
            };
          }

          if (entitlementDuplicate) {
            try { storage.removeItem("fink.pendingPurchase"); } catch (e) {}
            return {
              ok: true, verified: true, granted: false, duplicate: true,
              reason: "duplicate-purchase", productId: item.id,
              reference: reference, heroName: heroName, keys: 0
            };
          }

          var grant = rewards.grantKeys({
            heroName: heroName, amount: item.keys,
            source: "purchase:" + item.id,
            reference: "purchase:" + reference
          });
          if (!grant.ok)
            return {ok: false, reason: grant.reason || "grant-failed"};
          if (grant.granted || grant.reason === "already-granted" || grant.reason === "already-applied-recovered") {
            try { storage.removeItem("fink.pendingPurchase"); } catch (e) {}
          }
          return {
            ok: true, verified: true, granted: grant.granted,
            duplicate: !grant.granted,
            reason: grant.granted ? "" : "duplicate-purchase",
            productId: item.id, reference: reference,
            heroName: heroName, keys: grant.granted ? item.keys : 0,
            balance: grant.balance
          };
        });
      });
    }
    // Provider must resolve only after the ad SDK confirms completion.
    // This records an eligible claim; the rewards boundary grants the keys.
    function requestRewardedAd(context) {
      var options = context || {};
      var heroName = String(options.heroName || "").trim();
      if (!heroName) return Promise.resolve({ok: false, reason: "hero-required"});
      if (!rewardStore()) return Promise.resolve({ok: false, reason: "rewards-unavailable"});
      if (!provider || typeof provider.showRewardedAd !== "function")
        return Promise.resolve({ok: false, reason: "provider-unavailable"});
      if (rewardedRemaining() <= 0)
        return Promise.resolve({ok: false, reason: "daily-limit", remaining: 0});

      return Promise.resolve(providerSafeCall(function() {
        return provider.showRewardedAd({heroName: heroName});
      })).then(function(result) {
        if (!result || result === false)
          return {ok: false, reason: "provider-error", remaining: rewardedRemaining()};
        if (result.completed !== true)
          return {ok: false, reason: "ad-incomplete", remaining: rewardedRemaining()};
        var reference = String(result.reference || "").trim();
        if (!reference)
          return {ok: false, reason: "missing-reference", remaining: rewardedRemaining()};

        var claim = recordRewardedAd(true, reference);
        if (!claim.granted)
          return {ok: false, reason: claim.reason, reference: reference,
            heroName: heroName, keys: 0, remaining: claim.remaining};

        var grant = rewardStore().grantRewardedAd({
          completed: true, heroName: heroName, amount: 5,
          reference: "rewarded-ad:" + reference
        });
        if (!grant.ok || !grant.granted)
          return {ok: false, reason: grant.reason || "grant-failed",
            reference: reference, heroName: heroName, keys: 0,
            remaining: claim.remaining};

        return {ok: true, accepted: true, granted: true, reference: reference,
          heroName: heroName, keys: 5, balance: grant.balance,
          remaining: claim.remaining};
      });
    }

    function recoverPendingPurchases() {
      if (recoveryInProgress) return Promise.resolve({ok: false, reason: "in-progress"});
      recoveryInProgress = true;
      var pending = null;
      try { pending = JSON.parse(storage.getItem("fink.pendingPurchase") || "null"); } catch (e) { pending = null; }
      if (!pending || !pending.intentId || !pending.reference) { recoveryInProgress = false; return Promise.resolve({ok: false, reason: "no-pending"}); }
      var recoverFn = (provider && typeof provider.recoverPurchase === "function") ? provider.recoverPurchase : null;
      return Promise.resolve(providerSafeCall(function() {
        if (recoverFn) return recoverFn({reference: pending.reference, intentId: pending.intentId});
        return {verified: false, reason: "recovery-unavailable"};
      })).then(function(verification) {
        if (!verification || verification.verified !== true) {
          // retain pending on ambiguous/network failure
          if (verification && verification.reason !== "duplicate-transaction") {
            recoveryInProgress = false;
            return {ok: false, reason: verification.reason || "verification-failed"};
          }
          recoveryInProgress = false;
          return {ok: false, reason: "verification-failed"};
        }
        var item = product(pending.productId);
        var reference = String(pending.reference || "").trim();
        if (!item || String(verification.reference || "").trim() !== reference) {
          recoveryInProgress = false;
          return {ok: false, reason: "purchase-reference-mismatch"};
        }
        var verifiedState = read();
        verifiedState.verifiedPurchases[reference] = item.id;
        write(verifiedState);
        if (read().verifiedPurchases[reference] !== item.id) {
          recoveryInProgress = false;
          return {ok: false, reason: "purchase-verification-persistence-failed"};
        }
        var rewards = rewardStore();
        if (!rewards) { recoveryInProgress = false; return {ok: false, reason: "rewards-unavailable"}; }
        var heroName = String(pending.heroName || "").trim();
        if (!heroName) { recoveryInProgress = false; return {ok: false, reason: "hero-required"}; }
        var entitlement = rewards.recordPurchaseEntitlement({verified: true, productId: item.id, reference: reference, heroName: heroName});
        if (!entitlement.ok && entitlement.reason !== "already-recorded") { recoveryInProgress = false; return {ok: false, reason: entitlement.reason}; }
        // A server-backed recovery means the allocation is (or was) recorded on the
        // server; local canonical credit would double-count when allocations refresh.
        var serverBacked = verification.granted === true || verification.duplicate === true || verification.serverBacked === true;
        if (serverBacked) {
          // The server allocation is authoritative. Clear pending only when the
          // entitlement evidence is durably recorded; a later allocation refresh
          // will surface the keys.
          try { storage.removeItem("fink.pendingPurchase"); } catch (e) {}
          recoveryInProgress = false;
          return {ok: true, granted: verification.granted === true, duplicate: verification.duplicate === true, reason: ""};
        }
        var grant = rewards.grantKeys({heroName: heroName, amount: item.keys, source: "purchase:" + item.id, reference: "purchase:" + reference});
        if (grant.ok) {
          try { storage.removeItem("fink.pendingPurchase"); } catch (e) {}
        }
        recoveryInProgress = false;
        return {ok: !!grant.ok, granted: !!grant.granted, reason: grant.reason || ""};
      }).catch(function() { recoveryInProgress = false; return {ok: false, reason: "network-error"}; });
    }
    // Auto-recover pending purchases on initialization (best-effort).
    try { recoverPendingPurchases(); } catch (e) {}
    return {products: products, product: product, requestPurchase: requestPurchase, requestRewardedAd: requestRewardedAd, read: read, completedGame: completedGame, interstitialResult: interstitialResult, rewardedRemaining: rewardedRemaining, rewardedResult: rewardedResult, consentStatus: consentStatus, setConsent: setConsent, adsAllowed: adsAllowed, removeAdsOwned: removeAdsOwned, providerSafeCall: providerSafeCall, setRemoveAds: setRemoveAds, provider: provider, recoverPendingPurchases: recoverPendingPurchases};
  }

  root.createFinkMonetization = createFinkMonetization;
  root.finkSponsorCampaigns = function() {
    return SPONSOR_CAMPAIGNS.map(function(campaign) {
      return {id: campaign.id, sponsor: campaign.sponsor, title: campaign.title, copy: campaign.copy, url: campaign.url};
    });
  };
  function renderFinkSponsorSlot() {
    if (!root.document) return false;
    var slot = root.document.getElementById("ad-slot");
    if (!slot || !SPONSOR_CAMPAIGNS.length) return false;
    if (slot.getAttribute("data-sponsor-ready") === "true") return true;
    var card = root.document.getElementById("sponsor-ad-card");
    var label = root.document.getElementById("sponsor-ad-label");
    var status = root.document.getElementById("sponsor-ad-status");
    if (!card || !label || !status) return false;
    slot.setAttribute("data-sponsor-ready", "true");
    var index = 0;
    function showCampaign() {
      var campaign = SPONSOR_CAMPAIGNS[index];
      label.textContent = "Sponsored · " + campaign.sponsor;
      card.textContent = campaign.title + " — " + campaign.copy;
      card.dataset.campaignId = campaign.id;
      card.setAttribute("aria-label", "Sponsored: " + campaign.title);
      status.textContent = campaign.url ? "Tap to learn more" : "Sponsor link coming soon";
      index = (index + 1) % SPONSOR_CAMPAIGNS.length;
    }
    card.onclick = function() {
      var campaign = SPONSOR_CAMPAIGNS.filter(function(item) { return item.id === card.dataset.campaignId; })[0];
      if (!campaign) return;
      if (!campaign.url) {
        status.textContent = "This sponsor link is being prepared.";
        return;
      }
      if (!root.confirm || root.confirm("You are leaving Fink to visit " + campaign.sponsor + ". Continue?")) {
        if (root.cordova && root.cordova.InAppBrowser) root.cordova.InAppBrowser.open(campaign.url, "_system");
        else if (root.open) root.open(campaign.url, "_blank", "noopener");
      }
    };
    showCampaign();
    var seconds = Number(slot.getAttribute("data-rotation-seconds")) || 30;
    root.setInterval(showCampaign, Math.max(10, seconds) * 1000);
    return true;
  }
  root.renderFinkSponsorSlot = renderFinkSponsorSlot;
  if (root.document && root.document.addEventListener) {
    root.document.addEventListener("DOMContentLoaded", renderFinkSponsorSlot, false);
  }
  if (root.localStorage) root.finkMonetization = createFinkMonetization(root.localStorage);
  root.showFinkTestBanner = function() {
    if (!root.cordova || !root.admob || !root.admob.BannerAd || !root.finkMonetization) return false;
    var banner = new root.admob.BannerAd({adUnitId: TEST_BANNER_ID, position: "bottom"});
    banner.on("loadfail", function() {
      if (typeof root.refreshFinkMonetizationTestStatus == "function") root.refreshFinkMonetizationTestStatus();
    });
    return banner.show().then(function() {
      return true;
    }).catch(function() {
      return false;
    });
  };
  if (root.document && root.document.addEventListener) {
    root.document.addEventListener("deviceready", function() {
      root.showFinkTestBanner();
    }, false);
  }
  root.refreshFinkMonetizationTestStatus = function() {
    if (!root.document || !root.location || root.location.search.indexOf("monetizationTest=1") == -1) return false;
    var element = root.document.getElementById("monetization-test-status");
    if (!element || !root.finkMonetization) return false;
    var state = root.finkMonetization.read();
    element.hidden = false;
    element.textContent = "Monetization test: " +
      (state.interstitialDue ? "interstitial due" : state.eligibleGames + "/5 games") +
      " · " + Math.max(0, DAILY_REWARD_LIMIT - state.rewardedCompleted) + " rewarded ads left" +
      (state.removeAds ? " · ads removed" : "");
    return true;
  };
  if (typeof module !== "undefined") module.exports = {createFinkMonetization: createFinkMonetization, sponsorCampaigns: SPONSOR_CAMPAIGNS, productCatalogue: PRODUCT_CATALOGUE.map(function(item) { return Object.assign({}, item); })};
})(typeof window !== "undefined" ? window : globalThis);
