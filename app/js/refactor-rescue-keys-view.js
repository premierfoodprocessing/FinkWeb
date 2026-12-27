/* Local Rescue Keys test rig. It never connects to real ad or payment providers. */
(function(root) {
  "use strict";
  var section = document.getElementById("refactor-rescue-keys");
  if (!section || !root.createFinkMonetization ||
      !root.FinkHeroStore || !root.FinkKeyBalanceStore) return;

  var heroStore = root.FinkHeroStore.create(root.localStorage);
  var balanceStore = root.FinkKeyBalanceStore.create(root.localStorage);
  var heroSelect = document.getElementById("refactor-rescue-hero");
  var outcomeSelect = document.getElementById("refactor-rescue-outcome");
  var balanceLabel = document.getElementById("refactor-rescue-balance");
  var remainingLabel = document.getElementById("refactor-rescue-remaining");
  var resultLabel = document.getElementById("refactor-rescue-last-result");
  var confirmPurchase = document.getElementById("refactor-rescue-confirm-purchase");
  var q = function(sel) { return section && typeof section.querySelector === "function" ? section.querySelector(sel) : null; };
  var closest = function(node, sel) { return node && typeof node.closest === "function" ? node.closest(sel) : null; };
  var intro = q(".refactor_store_intro");
  var badge = q(".refactor_store_badge");
  var outcomeField = outcomeSelect ? closest(outcomeSelect, ".refactor_store_field") : null;
  var confirmLabel = confirmPurchase ? closest(confirmPurchase, "label") : null;
  var confirmText = confirmPurchase && confirmPurchase.parentElement && typeof confirmPurchase.parentElement.querySelector === "function" ? confirmPurchase.parentElement.querySelector("span") : null;
  var sequence = 0;

  /* The real providers are used when the deployment configures them. The
   * configuration carries the Worker URL, the session token, the publishable
   * Paystack public key and the advertisement unit. Nothing secret is ever
   * read here: the payment secret and the reward verification secret stay on
   * the Worker. Without that configuration the local test rig below is used,
   * so an unconfigured build never pretends a payment or an advert happened. */
  var config = root.FINK_MONETIZATION || {};
  var realProvider = null;
  if (config.workerUrl && root.FinkEntitlementClient && root.FinkMonetizationProviders) {
    var session = root.FinkEntitlementSession ? root.FinkEntitlementSession.create({
      baseUrl: config.workerUrl,
      storage: root.localStorage
    }) : null;
    var entitlementClient = root.FinkEntitlementClient.create({
      baseUrl: config.workerUrl,
      // The session token is issued by the Worker for the anonymous identity
      // this device already owns. It is never a shared credential.
      // The token is only ever the one the Worker issued for this device's
      // anonymous identity. A shared token in the page would let any visitor
      // act as that player, so the configuration may not supply one.
      token: function () {
        return session ? session.readToken() : "";
      },
      storage: root.localStorage,
      session: session || null
    });
    var paystack = root.FinkMonetizationProviders.createPaystackProvider({
      entitlementClient: entitlementClient,
      publicKey: config.paystackPublicKey || "",
      email: config.customerEmail || "",
      // The Worker identifies a hero by its id; the core names it.
      heroIdFor: heroIdFor
      // The charged amount comes from the Worker's intent, never from here.
    });
    // The advertisement provider is never supplied by the page configuration:
    // a page-supplied function could report a completed advert that never
    // happened. Only the built-in adapter is used, and it fails closed until
    // the provider issues a unique, server-verifiable reward reference.
    var adProvider = root.FinkMonetizationProviders.createGoogleRewardedAdProvider({
      adUnitId: config.rewardedAdUnitId || "",
      document: root.document
    });
    var rewarded = root.FinkMonetizationProviders.createRewardedAdProvider({
      entitlementClient: entitlementClient,
      adUnitId: config.rewardedAdUnitId || "",
      showAd: function (options) { return adProvider.showAd(options); }
    });
    realProvider = {
      name: "live",
      configured: function () { return paystack.configured() && rewarded.configured(); },
      purchaseProduct: function (product, context) {
        return paystack.purchaseProduct(product, {
          heroId: heroIdFor(context && context.heroName),
          heroName: context && context.heroName,
          appearanceId: heroAppearanceFor(context && context.heroName),
          confirmed: true
        });
      },
      verifyPurchase: function (purchase, product, context) {
        return paystack.verifyPurchase(purchase, product, {
          heroId: heroIdFor(context && context.heroName)
        });
      },
      showRewardedAd: function (context) {
        return rewarded.showRewardedAd({heroId: heroIdFor(context && context.heroName)});
      }
    };
  }

  /* The Worker identifies heroes by their id, not by their display name. */
  function heroFor(heroName) {
    return heroStore.list().filter(function (item) { return item && item.name === heroName; })[0] || null;
  }
  function heroIdFor(heroName) {
    var hero = heroFor(heroName);
    return hero && hero.id ? hero.id : "";
  }
  function heroAppearanceFor(heroName) {
    var hero = heroFor(heroName);
    return hero && hero.appearanceId ? hero.appearanceId : "";
  }

  var provider = {
    showRewardedAd: function() {
      return Promise.resolve({
        completed: outcomeSelect.value === "success",
        reference: "rescue-test-ad-" + Date.now() + "-" + (++sequence)
      });
    },
    purchaseProduct: function(product) {
      return Promise.resolve({
        reference: "rescue-test-purchase-" + Date.now() + "-" + (++sequence),
        productId: product.id
      });
    },
    verifyPurchase: function(purchase) {
      return Promise.resolve({
        verified: outcomeSelect.value === "success",
        reference: purchase.reference
      });
    }
  };

  /* The configured provider when there is one, otherwise the local test rig. */
  var activeProvider = realProvider || provider;
  var usingRealProvider = !!realProvider;
  var realPaymentConfigured = !!(realProvider && paystack && paystack.configured());
  var realAdConfigured = !!(realProvider && rewarded && rewarded.configured());
  var monetization = root.createFinkMonetization(
    root.localStorage, activeProvider, function() { return new Date(); },
    root.FinkRewardsBoundary
  );

  function applyModeUi() {
    if (usingRealProvider) {
      if (intro) intro.textContent = "Rescue Keys for your active Journey hero. Purchases use the configured payment service; adverts are available only when a real advert provider is configured.";
      if (badge) badge.innerHTML = realPaymentConfigured ? "<strong>SANDBOX PAYMENT MODE</strong> — purchases are verified by the server before keys are granted." : "<strong>PAYMENT SERVICE CONFIGURATION INCOMPLETE</strong> — purchases are unavailable until configuration is complete.";
      if (outcomeField) outcomeField.hidden = true;
      if (confirmText) confirmText.textContent = "Confirm ₦500 Quick Refill for 5 Rescue Keys for the selected hero. You will complete payment in the configured checkout.";
      if (resultLabel && resultLabel.textContent === "No test transaction result yet.") resultLabel.textContent = "No transaction result yet.";
    } else {
      if (intro) intro.textContent = "Rescue Keys for your active Journey hero. This build is test and simulation only — no real advert is shown and no money is charged.";
      if (badge) badge.innerHTML = "<strong>TEST / SIMULATION MODE ONLY</strong> — no real advert is shown and no money is charged.";
      if (outcomeField) outcomeField.hidden = false;
      if (confirmText) confirmText.textContent = "Confirm simulated ₦500 Quick Refill for 5 keys for the selected hero. This is not a real purchase.";
      if (resultLabel && resultLabel.textContent === "No transaction result yet.") resultLabel.textContent = "No test transaction result yet.";
    }
  }

  function activeName() {
    var hero = heroStore.active();
    return hero && hero.name ? hero.name : "";
  }

  function renderHeroes() {
    var heroes = heroStore.list();
    var selected = heroSelect.value || activeName();
    heroSelect.textContent = "";
    heroes.forEach(function(hero) {
      var option = document.createElement("option");
      option.value = hero.name;
      option.textContent = hero.name;
      heroSelect.appendChild(option);
    });
    if (heroes.some(function(hero) { return hero.name === selected; })) {
      heroSelect.value = selected;
    } else if (activeName()) {
      heroSelect.value = activeName();
    }
  }

  var lastRefreshedName = "";
  var refreshInFlight = Object.create(null);
  var lastRefreshRequestId = Object.create(null);
  function render() {
    var watch = document.getElementById("refactor-rescue-watch-ads");
    var buy = document.getElementById("refactor-rescue-buy-keys");
    try {
      renderHeroes();
      var name = heroSelect.value || activeName();
      var displayBalance = function() {
        var balance = name ? balanceStore.available(name) : 0;
        balanceLabel.textContent = String(balance);
        remainingLabel.textContent = String(monetization.rewardedRemaining());
        watch.disabled = !name || monetization.rewardedRemaining() <= 0;
        buy.disabled = !name;
      };
      displayBalance();
      if (name && entitlementClient && !refreshInFlight[name]) {
        var requestId = (lastRefreshRequestId[name] || 0) + 1;
        lastRefreshRequestId[name] = requestId;
        refreshInFlight[name] = true;
        balanceStore.refreshServerBalance(name, entitlementClient).then(function(result) {
          refreshInFlight[name] = false;
          if (result && result.ok && lastRefreshRequestId[name] === requestId) {
            lastRefreshedName = name;
            displayBalance();
          }
        }).catch(function() {
          refreshInFlight[name] = false;
        });
      }
    } catch (error) {
      // Never present an unreadable canonical wallet as an empty balance or
      // leave reward actions enabled after a failed wallet read.
      balanceLabel.textContent = "Unavailable";
      watch.disabled = true;
      buy.disabled = true;
      resultLabel.textContent = "Rescue Keys unavailable — wallet could not be read safely. The key balance cannot be confirmed; actions are disabled.";
    }
  }

  function showResult(label, result) {
    var status = result && result.ok ? "SUCCESS" : "FAILURE";
    var reason = result && result.reason ? " — " + result.reason : "";
    var keys = result && typeof result.keys === "number" ? "; keys granted: " + result.keys : "";
    var suffix = usingRealProvider
      ? (realPaymentConfigured ? " Payment was verified by the server before any keys were granted." : " The configured payment service could not complete this request.")
      : ". Simulation only; no real provider was contacted.";
    resultLabel.textContent = label + ": " + status + reason + keys + suffix;
    render();
  }

  heroSelect.addEventListener("change", function() {
    heroStore.select(heroSelect.value);
    render();
  });

  document.getElementById("refactor-rescue-watch-ads").addEventListener("click", function() {
    var name = heroSelect.value;
    if (!name) return;
    if (usingRealProvider && !realAdConfigured) {
      resultLabel.textContent = "Watch Ads: unavailable — no real advert provider is configured. No keys were granted.";
      render();
      return;
    }
    if (monetization.rewardedRemaining() <= 0) {
      resultLabel.textContent = "Watch Ads: FAILURE — daily-limit. No keys granted.";
      render();
      return;
    }
    resultLabel.textContent = usingRealProvider ? "Requesting advert..." : "Running simulated advert...";
    monetization.requestRewardedAd({heroName: name}).then(function(result) {
      showResult("Watch Ads", result);
    }).catch(function() {
      resultLabel.textContent = "Watch Ads: FAILURE — unexpected error.";
      render();
    });
  });

  document.getElementById("refactor-rescue-buy-keys").addEventListener("click", function() {
    var name = heroSelect.value;
    if (!name) return;
    if (usingRealProvider && !realPaymentConfigured) {
      resultLabel.textContent = "Buy Keys: unavailable — the payment service is not fully configured. No money was charged and no keys were granted.";
      render();
      return;
    }
    if (!confirmPurchase.checked) {
      resultLabel.textContent = "Buy Keys: select the confirmation checkbox first. No transaction attempted.";
      return;
    }
    confirmPurchase.checked = false;
    resultLabel.textContent = usingRealProvider ? "Starting ₦500 Quick Refill checkout..." : "Running simulated ₦500 Quick Refill...";
    monetization.requestPurchase("rescue-keys-quick-refill-5", {
      heroName: name, confirmed: true
    }).then(function(result) {
      showResult("Buy Keys (₦500 Quick Refill)", result);
    }).catch(function() {
      resultLabel.textContent = "Buy Keys: FAILURE — unexpected error.";
      render();
    });
  });

  document.addEventListener("fink:route-changed", function(event) {
    if (event.detail && event.detail.route === "store") {
      if (root.FinkRefactorShell && typeof root.FinkRefactorShell.shopVisible === "function" && !root.FinkRefactorShell.shopVisible()) {
        if (root.FinkRefactorShell.router && root.FinkRefactorShell.router.current() === "store") root.FinkRefactorShell.router.navigate("home", true);
        return;
      }
      applyModeUi();
      render();
    }
  });

  // React to wallet changes from other views (Journey battle, Classic, etc.)
  if (typeof document.addEventListener === "function") {
    document.addEventListener("fink:wallet-changed", function(event) {
      var detail = event.detail || {};
      if (!detail.playerName) return;
      var name = activeName();
      if (detail.playerName === name) {
        render();
      }
    });
  }

  applyModeUi();
  render();
})(typeof window !== "undefined" ? window : this);
