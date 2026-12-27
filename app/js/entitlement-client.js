/* Fink entitlement client — talks to the Cloudflare Worker contract.
 *
 * This is the ONLY client-side path that may grant keys from a real payment.
 * It deliberately:
 *   - requires one explicitly selected AND confirmed hero;
 *   - never trusts a browser-side success message — only the Worker's verified
 *     response counts;
 *   - grants nothing for failed, cancelled, pending, or unverified payments;
 *   - is idempotent — replaying a reference grants nothing twice;
 *   - never grants a purchase to a different hero than the one selected.
 *
 * It contains no secrets and makes no network call unless a Worker URL is
 * configured. The local simulated test rig (refactor-rescue-keys-view.js) is
 * untouched and remains the default path.
 *
 * The Worker's current contract is intent based: a purchase is bound to a
 * server-issued intent (POST /intent) for one hero the player owns, and the
 * payment is verified with POST /verify {intentId, reference}. The earlier
 * {reference, heroId} form is still accepted here for callers that already
 * hold a verified reference, but the Worker no longer accepts a client hero
 * id on /verify, so the intent flow is the one to use.
 */
(function (root) {
  "use strict";

  var PRODUCT_ID = "rescue-keys-quick-refill-5";
  var PRICE_NAIRA = 500;
  var KEYS = 5;

  function create(options) {
    options = options || {};
    var baseUrl = String(options.baseUrl || "").trim();
    var fetchFn = options.fetch || (typeof fetch !== "undefined" ? fetch : null);
    var clock = options.clock || Date.now;
    var storage = options.storage || (typeof localStorage !== "undefined" ? localStorage : null);
    var TOKEN_KEY = "fink.entitlement.session.v1";

    function configured() {
      return !!baseUrl;
    }

    /* The Worker's protected endpoints need the player's session token. It is
     * a session credential, not a secret, and it is never written into the
     * page source. */
    function token() {
      if (typeof options.token === "function") return String(options.token() || "");
      if (options.token) return String(options.token);
      try { return String(storage && storage.getItem(TOKEN_KEY) || ""); } catch (error) { return ""; }
    }

    function setToken(value) {
      try { if (storage) storage.setItem(TOKEN_KEY, String(value || "")); } catch (error) {}
    }

    /* The Worker needs a session before it will answer a protected call, and
     * it needs the hero registered before an intent can be bound to it. Both
     * are obtained here so no caller has to remember them. */
    function ensureSession() {
      if (!options.session || typeof options.session.ensure !== "function") {
        return Promise.resolve({ok: true, sessionToken: token()});
      }
      return options.session.ensure().then(function (result) {
        if (!result || result.ok !== true) {
          return {ok: false, reason: (result && result.reason) || "session-unavailable"};
        }
        return {ok: true, sessionToken: result.sessionToken || token()};
      });
    }

    // POST /auth/hero/register {heroes:[{heroId, heroName, appearanceId}]}
    // The Worker only binds an intent to a hero the player owns, so the hero
    // is registered before an intent is created.
    function registerHero(hero) {
      if (!hero || !hero.heroId) return Promise.resolve({ok: false, reason: "hero-required"});
      return ensureSession().then(function (session) {
        if (!session.ok) return session;
        return request("/auth/hero/register", "POST", {
          heroes: [{
            heroId: String(hero.heroId),
            heroName: String(hero.heroName || hero.heroId),
            appearanceId: String(hero.appearanceId || "hero-01-blue")
          }]
        });
      });
    }

    /* One JSON request that never reports a failure as a success. A non-2xx
     * response, an unparsable body and a network error are all failures. */
    function request(path, method, body, retried) {
      if (!configured()) return Promise.resolve({ok: false, reason: "worker-not-configured"});
      var headers = {"content-type": "application/json", accept: "application/json"};
      var session = token();
      if (session) headers.Authorization = "Bearer " + session;
      var init = {method: method || "GET", headers: headers};
      if (body !== undefined && body !== null) init.body = JSON.stringify(body);
      return Promise.resolve().then(function () {
        return fetchFn(baseUrl.replace(/\/$/, "") + path, init);
      }).then(function (response) {
        // An expired or revoked session is replaced once and the call is
        // retried. Every endpoint used here is idempotent, so the retry
        // cannot grant twice. The retry happens at most once.
        if (response.status === 401 && !retried && options.session &&
            typeof options.session.ensure === "function" && typeof options.session.invalidate === "function") {
          return options.session.invalidate()
            .then(function () { return options.session.ensure({force: true}); })
            .then(function (fresh) {
              if (!fresh || fresh.ok !== true) {
                return {ok: false, status: 401, reason: "session-refresh-failed"};
              }
              return request(path, method, body, true);
            });
        }
        return response.text().then(function (text) {
          var payload = null;
          try { payload = text ? JSON.parse(text) : null; } catch (error) { payload = null; }
          if (!response.ok) {
            return {ok: false, status: response.status,
              reason: (payload && payload.reason) || ("http-" + response.status)};
          }
          if (!payload || typeof payload !== "object") {
            return {ok: false, reason: "malformed-response"};
          }
          return payload;
        });
      }).catch(function () {
        return {ok: false, reason: "network-error"};
      });
    }

    // POST /intent {heroId, productId} -> {ok, intentId}
    // The server decides which hero the purchase may be bound to.
    function createIntent(heroId, productId) {
      if (!heroId) return Promise.resolve({ok: false, reason: "missing-hero"});
      return ensureSession().then(function (session) {
        if (!session.ok) return session;
        return request("/intent", "POST", {
          heroId: String(heroId),
          productId: productId || PRODUCT_ID
        });
      });
    }

    // POST /purchase/recover {reference} -> {ok, reference, granted}
    function recoverPurchase(reference) {
      if (!reference) return Promise.resolve({ok: false, reason: "missing-reference", keys: 0, granted: false});
      return request("/purchase/recover", "POST", {reference: String(reference)})
        .then(function (body) {
          if (!body || body.ok !== true) {
            return {ok: false, reason: (body && body.reason) || "recovery-failed", reference: reference, keys: 0, granted: false};
          }
          return {ok: true, reference: body.reference || reference, keys: Number(body.keys) || 0, granted: body.granted === true, duplicate: !!body.duplicate};
        });
    }

    // POST /verify {intentId, reference} -> {ok, reference, heroId, keys, granted}
    // The Worker verifies the payment with the provider; this client never
    // asserts that a payment happened.
    function verifyWithIntent(intentId, reference) {
      if (!intentId) return Promise.resolve({ok: false, reason: "missing-intent", keys: 0, granted: false});
      if (!reference) return Promise.resolve({ok: false, reason: "missing-reference", keys: 0, granted: false});
      return request("/verify", "POST", {
        intentId: String(intentId),
        reference: String(reference)
      }).then(function (body) {
        if (!body || body.ok !== true) {
          return {ok: false, reason: (body && body.reason) || "unverified",
            reference: String(reference), keys: 0, granted: false};
        }
        return {ok: true, reference: body.reference, heroId: body.heroId,
          keys: Number(body.keys) || 0, granted: body.granted === true,
          duplicate: !!body.duplicate};
      });
    }

    // POST /ad/claim {heroId, reference} -> {ok, granted, keys}
    // The advertisement completion is only a claim: the Worker verifies the
    // reward with its configured authority before any key is granted.
    function claimRewardedAd(heroId, reference) {
      if (!heroId) return Promise.resolve({ok: false, reason: "missing-hero", keys: 0, granted: false});
      if (!reference) return Promise.resolve({ok: false, reason: "missing-reference", keys: 0, granted: false});
      return ensureSession().then(function (session) {
        if (!session.ok) return session;
        return request("/ad/claim", "POST", {
          heroId: String(heroId),
          reference: String(reference)
        });
      }).then(function (body) {
        if (!body || body.ok !== true) {
          return {ok: false, reason: (body && body.reason) || "ad-not-verified",
            reference: String(reference), keys: 0, granted: false};
        }
        return {ok: true, reference: body.reference, heroId: body.heroId,
          keys: Number(body.keys) || 0, granted: body.granted === true};
      });
    }

    function allocations() {
      return ensureSession().then(function(session) {
        return session.ok ? request("/allocations", "GET", null) : session;
      });
    }

    function spendWallet(quantity, idempotencyKey) {
      if (quantity !== 1) return Promise.resolve({ok:false,reason:"invalid-quantity"});
      if (!idempotencyKey) return Promise.resolve({ok:false,reason:"missing-idempotency-key"});
      return ensureSession().then(function(session) {
        if (!session.ok) return session;
        return request("/wallet/spend", "POST", {
          quantity: 1,
          idempotencyKey: String(idempotencyKey)
        });
      });
    }

    // GET /classic/progress returns the authenticated player's persisted
    // per-difficulty win counters and the matching reward thresholds.
    function classicProgress() {
      if (!token()) return Promise.resolve({ok: false, reason: "session-unavailable"});
      return request("/classic/progress", "GET", null);
    }

    function spend(heroId, quantity, idempotencyKey) {
      if (!heroId) return Promise.resolve({ok: false, reason: "missing-hero"});
      if (!idempotencyKey) return Promise.resolve({ok: false, reason: "missing-idempotency-key"});
      return request("/spend", "POST", {
        heroId: String(heroId),
        quantity: Number(quantity) || 0,
        idempotencyKey: String(idempotencyKey)
      });
    }

    // POST /verify {reference, heroId} -> {ok, reference, heroId, keys, granted}
    function verify(reference, heroId) {
      if (!configured()) return Promise.resolve({ok: false, reason: "worker-not-configured"});
      if (!reference) return Promise.resolve({ok: false, reason: "missing-reference"});
      if (!heroId) return Promise.resolve({ok: false, reason: "missing-hero"});
      return fetchFn(baseUrl.replace(/\/$/, "") + "/verify", {
        method: "POST",
        headers: {"content-type": "application/json"},
        body: JSON.stringify({reference: String(reference), heroId: String(heroId)})
      }).then(function (response) {
        return response.json();
      }).then(function (body) {
        if (!body || !body.ok) {
          return {ok: false, reason: (body && body.reason) || "unverified",
            reference: reference, heroId: String(heroId), keys: 0, granted: false};
        }
        return {ok: true, reference: body.reference, heroId: body.heroId,
          keys: Number(body.keys) || 0, granted: body.granted === true};
      }).catch(function () {
        return {ok: false, reason: "network-error", reference: reference,
          heroId: String(heroId), keys: 0, granted: false};
      });
    }

    // GET /grant?reference= -> {ok, reference, granted}
    function alreadyGranted(reference) {
      if (!configured() || !reference) return Promise.resolve(false);
      return fetchFn(baseUrl.replace(/\/$/, "") + "/grant?reference=" + encodeURIComponent(reference))
        .then(function (response) { return response.json(); })
        .then(function (body) { return !!(body && body.granted); })
        .catch(function () { return false; });
    }

    // High-level purchase flow. The caller supplies a reference produced by
    // the payment provider and the single hero id the player explicitly
    // selected and confirmed. Nothing here grants keys without Worker proof.
    function purchase(reference, heroId) {
      if (!reference) return Promise.resolve({ok: false, reason: "missing-reference", keys: 0});
      if (!heroId) return Promise.resolve({ok: false, reason: "missing-hero", keys: 0});
      return verify(reference, heroId).then(function (result) {
        if (!result.ok || result.granted !== true) {
          return {ok: false, reason: result.reason || "unverified",
            reference: reference, heroId: String(heroId), keys: 0};
        }
        return {ok: true, reference: reference, heroId: String(heroId),
          keys: result.keys || KEYS, priceNaira: PRICE_NAIRA, productId: PRODUCT_ID};
      });
    }

    return {
      configured: configured,
      productId: PRODUCT_ID,
      priceNaira: PRICE_NAIRA,
      keys: KEYS,
      verify: verify,
      alreadyGranted: alreadyGranted,
      purchase: purchase,
      createIntent: createIntent,
      verifyWithIntent: verifyWithIntent,
      recoverPurchase: recoverPurchase,
      claimRewardedAd: claimRewardedAd,
      registerHero: registerHero,
      ensureSession: ensureSession,
      allocations: allocations,
      spendWallet: spendWallet,
      classicProgress: classicProgress,
      spend: spend,
      token: token,
      setToken: setToken,
      request: request
    };
  }

  root.FinkEntitlementClient = {create: create, productId: PRODUCT_ID,
    priceNaira: PRICE_NAIRA, keys: KEYS};

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FinkEntitlementClient;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);