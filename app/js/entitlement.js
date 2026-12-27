/* Fink entitlement core (provider-independent).
 *
 * This is the shared contract between a future server-side verifier and the
 * client. It is a thin adapter over the existing FinkRewardsBoundary, which
 * already enforces verified-only grants and reference idempotency. It contains
 * no secrets, no credentials, and no network code.
 *
 * A purchase is only real when a verifier returns {ok: true, verified: true,
 * reference: <same reference>}. Everything else — browser success, pending,
 * failed, or unverified — grants nothing.
 */
(function (root) {
  "use strict";

  var STORAGE_KEY = "fink.entitlements.v1";

  function create(options) {
    options = options || {};
    var storage = options.storage || (typeof localStorage !== "undefined" ? localStorage : null);
    var clock = options.clock || Date.now;

    function boundary() {
      return options.rewardsBoundary ||
        root.FinkRewardsBoundary ||
        (typeof require === "function" ? require("./rewards-boundary.js") : null);
    }
    function store() {
      var api = boundary();
      return api && typeof api.create === "function" ? api.create(storage) : null;
    }

    function read() {
      var raw;
      try { raw = storage.getItem(STORAGE_KEY); } catch (error) { raw = null; }
      if (!raw) return {version: 1, grants: {}};
      try {
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return {version: 1, grants: {}};
        parsed.grants = parsed.grants && typeof parsed.grants === "object" ? parsed.grants : {};
        return parsed;
      } catch (error) {
        return {version: 1, grants: {}};
      }
    }

    function hasGrant(reference) {
      if (!reference) return false;
      var state = read();
      return Object.prototype.hasOwnProperty.call(state.grants, reference);
    }

    function recordGrant(reference, heroId, keys, at) {
      if (!reference || !heroId) return {ok: false, reason: "missing-reference-or-hero"};
      if (hasGrant(reference)) return {ok: true, duplicate: true, granted: 0};
      var state = read();
      state.grants[reference] = {
        heroId: String(heroId),
        keys: Number(keys) || 0,
        at: at || new Date().toISOString()
      };
      try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) {}
      return {ok: true, duplicate: false, granted: Number(keys) || 0};
    }

    // verifyPurchase is the ONLY safe entry point. It runs the supplied
    // verifier (server-side in production) and only records a grant when the
    // verifier confirms the exact same reference. Browser-only success, a
    // missing verifier, or any non-matching reference grants nothing.
    function verifyPurchase(reference, heroId, keys, verifier) {
      if (!reference) return {ok: false, reason: "missing-reference", granted: 0};
      if (!heroId) return {ok: false, reason: "missing-hero", granted: 0};
      if (typeof verifier !== "function") return {ok: false, reason: "no-verifier", granted: 0};
      var result;
      try { result = verifier(reference, heroId, keys); } catch (error) {
        return {ok: false, reason: "verifier-threw", granted: 0, reference: reference};
      }
      if (!result || !result.verified || result.reference !== reference) {
        return {ok: false, reason: "unverified", granted: 0, reference: reference};
      }
      return recordGrant(reference, heroId, keys, result.at);
    }

    // Delegate to the existing reward boundary when available, so the
    // canonical key-balance grant path (verified-only, reference-idempotent,
    // hero-specific) is reused rather than reimplemented. The caller supplies
    // the verified flag; the boundary refuses anything that is not verified.
    function grantVerified(reference, heroName, keys, verified) {
      var b = store();
      if (!b || typeof b.recordPurchaseEntitlement !== "function") {
        return {ok: false, reason: "no-reward-boundary", granted: 0};
      }
      return b.recordPurchaseEntitlement({
        productId: "rescue-keys-quick-refill-5",
        reference: reference,
        heroName: heroName,
        verified: verified === true,
        amount: keys
      });
    }

    return {
      storageKey: STORAGE_KEY,
      read: read,
      hasGrant: hasGrant,
      recordGrant: recordGrant,
      verifyPurchase: verifyPurchase,
      grantVerified: grantVerified
    };
  }

  root.FinkEntitlement = {create: create, storageKey: STORAGE_KEY};

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FinkEntitlement;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);