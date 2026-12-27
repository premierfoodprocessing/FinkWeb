/* Provider-independent reward boundary. Providers may request grants, but the game never trusts them directly. */
(function(root, factory) {
  var api = factory(root.FinkKeyBalanceStore || (typeof require === "function" ? require("./key-balance-store.js") : null), root.FinkHeroStore || (typeof require === "function" ? require("./hero-store.js") : null));
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkRewardsBoundary = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(keyBalanceApi, heroStoreApi) {
  "use strict";
  var KEY = "fink.refactor.rewards.v1", VERSION = 1;
  function id(name) { return String(name || "").trim().toLowerCase(); }
  function number(value) { value = Number(value); return isFinite(value) ? Math.max(0, Math.floor(value)) : 0; }
  function parse(raw, fallback) { try { var value = JSON.parse(raw || "null"); return value && typeof value === "object" ? value : fallback; } catch (error) { return fallback; } }
  function create(storage, dependencies) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    dependencies = dependencies || {};
    var balances = dependencies.keyBalance || keyBalanceApi, heroes = dependencies.heroStore || heroStoreApi;
    function read() {
      var value = parse(storage && storage.getItem(KEY), null);
      if (!value || value.version !== VERSION || !value.heroes || typeof value.heroes !== "object") return {version: VERSION, heroes: {}, entitlements: {}};
      value.entitlements = value.entitlements && typeof value.entitlements === "object" ? value.entitlements : {};
      return value;
    }
    function write(value) {
      if (!storage) return false;
      var serialized = JSON.stringify(value);
      try { storage.setItem(KEY, serialized); } catch (error) {}
      try { return storage.getItem(KEY) === serialized; } catch (error) { return false; }
    }
    function heroRecord(state, identity) {
      var playerId = identity.playerId;
      if (!state.heroes[playerId]) state.heroes[playerId] = {playerId: playerId, name: identity.displayName, grants: {}, entitlements: {}};
      state.heroes[playerId].name = identity.displayName;
      state.heroes[playerId].grants = state.heroes[playerId].grants && typeof state.heroes[playerId].grants === "object" ? state.heroes[playerId].grants : {};
      state.heroes[playerId].entitlements = state.heroes[playerId].entitlements && typeof state.heroes[playerId].entitlements === "object" ? state.heroes[playerId].entitlements : {};
      return state.heroes[playerId];
    }
    function syncHero(name, balance) {
      if (!heroes || !heroes.create) return;
      var store = heroes.create(storage), target = store.list().filter(function(hero) { return id(hero.name) === id(name); })[0];
      if (target) store.saveProgress(target.state, balance, target.name);
    }
    function grantKeys(options) {
      options = options || {};
      var name = String(options.heroName || "").trim(), amount = number(options.amount), source = String(options.source || "").trim(), reference = String(options.reference || "").trim();
      if (!id(name) || amount < 1 || !source || !reference || !balances) return {ok: false, granted: false, reason: "invalid-reward"};
      var balanceStore = balances.create(storage), identity;
      try { identity = balanceStore.playerIdentity(name); }
      catch (error) { return {ok: false, granted: false, reason: error.code || error.message || "wallet-identity-unavailable"}; }
      var state = read(), hero = heroRecord(state, identity);
      if (hero.grants[reference]) {
        var previous = hero.grants[reference];
        if (String(previous.source || "") !== source ||
            number(previous.amount) !== amount) {
          return {ok: false, granted: false, reason: "reference-conflict", reference: reference};
        }
        return {ok: true, granted: false, reason: "already-granted",
          source: previous.source, reference: reference,
          balance: balances.create(storage).reconcile(name, 0)};
      }

      if (!balanceStore.applyReward)
        return {ok: false, granted: false, reason: "safe-reward-operation-unavailable"};

      var applied = balanceStore.applyReward(name, amount, reference, source);
      if (!applied.ok)
        return {ok: false, granted: false, reason: applied.reason, reference: reference};

      var next = applied.balance;
      try { syncHero(name, next); } catch (error) {}
      hero.grants[reference] = {source: source, amount: amount, grantedAt: new Date().toISOString()};

      if (!write(state) || !hasGrant(name, reference)) {
        return {ok: false, granted: false, reason: "ledger-persistence-failed",
          reference: reference, balance: next, applied: true};
      }

      return {ok: true, granted: !applied.alreadyApplied,
        recovered: !!applied.alreadyApplied,
        reason: applied.alreadyApplied ? "already-applied-recovered" : "granted",
        source: source, reference: reference, amount: amount, balance: next};
    }
    function grantRewardedAd(options) {
      options = options || {};
      if (options.completed !== true) return {ok: false, granted: false, reason: "ad-incomplete"};
      var reference = String(options.reference || "").trim();
      if (reference && reference.indexOf("rewarded-ad:") !== 0) reference = "rewarded-ad:" + reference;
      return grantKeys({heroName: options.heroName, amount: options.amount || 5, source: "rewarded-ad", reference: reference});
    }
    function recordPurchaseEntitlement(options) {
      options = options || {};
      var productId = String(options.productId || "").trim();
      var reference = String(options.reference || "").trim();
      var heroName = String(options.heroName || "").trim();
      var keyProduct = productId === "rescue-keys-quick-refill-5";
      if (options.verified !== true || !productId || !reference)
        return {ok: false, recorded: false, reason: "purchase-unverified"};
      if (keyProduct && !id(heroName))
        return {ok: false, recorded: false, reason: "hero-required"};

      var state = read(), existing = state.entitlements[reference];
      if (existing) {
        if (existing.productId !== productId)
          return {ok: false, recorded: false, reason: "reference-conflict"};
        if (keyProduct && (!existing.heroName ||
            id(existing.heroName) !== id(heroName)))
          return {ok: false, recorded: false, reason: "hero-mismatch"};
        if (existing.heroName && heroName &&
            id(existing.heroName) !== id(heroName))
          return {ok: false, recorded: false, reason: "hero-mismatch"};
        return {ok: true, recorded: false, reason: "already-recorded",
          productId: productId, reference: reference,
          heroName: existing.heroName || ""};
      }

      state.entitlements[reference] = {
        productId: productId, heroName: heroName,
        recordedAt: new Date().toISOString()
      };
      if (!write(state) || read().entitlements[reference] === undefined)
        return {ok: false, recorded: false, reason: "entitlement-persistence-failed"};
      return {ok: true, recorded: true, productId: productId,
        reference: reference, heroName: heroName};
    }
    function hasGrant(name, reference) {
      if (!name || !balances) return false;
      try {
        var identity = balances.create(storage).playerIdentity(name);
        var hero = read().heroes[identity.playerId];
        return !!(hero && hero.grants && hero.grants[reference]);
      } catch (error) { return false; }
    }
    function hasEntitlement(name, reference) {
      var state = read(), entitlement = state.entitlements[reference];
      if (entitlement) {
        if (entitlement.productId === "rescue-keys-quick-refill-5")
          return !!name && !!entitlement.heroName && id(name) === id(entitlement.heroName);
        return true;
      }
      return !!(name && state.heroes[id(name)] && state.heroes[id(name)].entitlements && state.heroes[id(name)].entitlements[reference]);
    }
    return {read: read, grantKeys: grantKeys, grantRewardedAd: grantRewardedAd, recordPurchaseEntitlement: recordPurchaseEntitlement, hasGrant: hasGrant, hasEntitlement: hasEntitlement};
  }
  return {KEY: KEY, VERSION: VERSION, id: id, create: create};
});
