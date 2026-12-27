/* Fink entitlement session — obtains the Worker's session token.
 *
 * The Worker's protected endpoints (/intent, /verify, /ad/claim, /allocations,
 * /spend) require a bearer session token that the SERVER issues. This module
 * performs that existing handshake using the anonymous identity the app
 * already keeps:
 *
 *   POST {baseUrl}/auth/guest/register
 *        {anonymousPlayerId, anonymousPlayerSecret}
 *   -> {ok: true, sessionToken, playerId}
 *
 * The token is a short-lived signed session for ONE player. The browser never
 * invents, shares or stores a credential of its own: the anonymous identity's
 * secret is proven to the Worker, and the Worker returns the session for that
 * identity only. The token is kept in local storage so a reload does not
 * create a second identity, and it is cleared when the Worker rejects it so a
 * fresh session can be obtained.
 *
 * No secret is embedded here: the Worker URL is configuration, and the
 * anonymous identity secret never leaves this module.
 */
(function (root) {
  "use strict";

  var TOKEN_KEY = "fink.entitlement.session.v1";

  function create(options) {
    options = options || {};
    var baseUrl = String(options.baseUrl || "").replace(/\/+$/, "");
    var storage = options.storage || (typeof localStorage !== "undefined" ? localStorage : null);
    var fetchImpl = options.fetch || (typeof fetch !== "undefined" ? fetch.bind(root) : null);
    var identityApi = options.identity || root.FinkAnonymousIdentity || null;

    function configured() {
      return !!baseUrl && !!fetchImpl;
    }

    function readToken() {
      try { return String(storage && storage.getItem(TOKEN_KEY) || ""); } catch (error) { return ""; }
    }

    function writeToken(value) {
      try { if (storage) storage.setItem(TOKEN_KEY, String(value || "")); } catch (error) {}
    }

    function clearToken() {
      try { if (storage) storage.removeItem(TOKEN_KEY); } catch (error) {}
    }

    /* The anonymous identity the app already owns. */
    function identity() {
      if (!identityApi || typeof identityApi.create !== "function") return null;
      try {
        var created = identityApi.create({storage: storage});
        var record = created.current ? created.current() : null;
        if (!record || !record.playerId || !record.playerSecret) return null;
        return record;
      } catch (error) {
        return null;
      }
    }

    /* Exchange the anonymous identity for a session token. */
    function register(record) {
      if (!configured()) return Promise.resolve({ok: false, reason: "not-configured"});
      if (!record) return Promise.resolve({ok: false, reason: "identity-unavailable"});
      return Promise.resolve().then(function () {
        return fetchImpl(baseUrl + "/auth/guest/register", {
          method: "POST",
          headers: {"content-type": "application/json", accept: "application/json"},
          body: JSON.stringify({
            anonymousPlayerId: String(record.playerId),
            anonymousPlayerSecret: String(record.playerSecret)
          })
        });
      }).then(function (response) {
        return response.text().then(function (text) {
          var payload = null;
          try { payload = text ? JSON.parse(text) : null; } catch (error) { payload = null; }
          if (!response.ok || !payload || payload.ok !== true) {
            return {ok: false, reason: (payload && payload.reason) || ("http-" + response.status)};
          }
          if (!payload.sessionToken) return {ok: false, reason: "missing-session-token"};
          writeToken(payload.sessionToken);
          return {ok: true, sessionToken: payload.sessionToken, playerId: payload.playerId || null};
        });
      }).catch(function () {
        return {ok: false, reason: "network-error"};
      });
    }

    function parseJwtPayload(token) {
      try {
        var parts = String(token || "").split(".");
        if (parts.length !== 3) return null;
        var base64Url = parts[1];
        var base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        var jsonPayload = decodeURIComponent(atob(base64).split("").map(function(c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(""));
        return JSON.parse(jsonPayload);
      } catch (error) {
        return null;
      }
    }

    /* Reuse a stored session when there is one, otherwise obtain a new one. */
    function ensure(options2) {
      options2 = options2 || {};
      if (options2.force) clearToken();
      var existing = readToken();
      if (existing && !options2.force) {
        var payload = parseJwtPayload(existing);
        var now = Math.floor(Date.now() / 1000);
        if (payload && payload.exp && payload.exp < now) {
          clearToken();
        } else {
          return Promise.resolve({ok: true, sessionToken: existing, reused: true});
        }
      }
      return register(identity());
    }

    /* Drop the stored session, for example after the Worker rejected it. */
    function invalidate() {
      clearToken();
      return {ok: true};
    }

    return {
      configured: configured,
      readToken: readToken,
      setToken: writeToken,
      clearToken: clearToken,
      invalidate: invalidate,
      register: register,
      ensure: ensure,
      tokenKey: TOKEN_KEY
    };
  }

  root.FinkEntitlementSession = {create: create, tokenKey: TOKEN_KEY};

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FinkEntitlementSession;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
