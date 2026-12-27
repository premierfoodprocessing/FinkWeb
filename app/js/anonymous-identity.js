/* Fink anonymous application identity.
 *
 * This is a SEPARATE identity concern from:
 *   - in-game player names ("Player 1" / "Player 2" / named players)
 *   - registered profiles and profile IDs (fink.refactor.profile-store.v1)
 *   - hero identity (fink.refactor.hero-roster.v1)
 *   - Rescue Key balances (fink.refactor.key-balances.v2), keyed by this ID
 *   - saved-match identities (fink.refactor.match-store.v1)
 *   - scoreboards (fink.refactor.scoreboard.v1)
 *
 * This module ONLY creates and retrieves the stable anonymous identity. It
 * never reads, writes, rewrites, or migrates any other game storage, and it
 * It does not own mutable game progress or display names. The local Rescue
 * Key wallet uses its playerId while Journey heroes retain their display names.
 */
(function (root) {
  "use strict";

  var STORAGE_KEY = "fink.anonymous-player.v1";

  function validPlayerId(value) {
    return typeof value === "string" && /^[0-9a-f]{32}$/.test(value);
  }

  function createAnonymousIdentity(options) {
    options = options || {};
    var playerApi = options.player || root.FinkAnonymousPlayer ||
      (typeof require === "function" ? require("./anonymous-player.js") : null);
    var storage = options.storage ||
      (typeof localStorage !== "undefined" ? localStorage : null);
    var cryptoApi = options.crypto ||
      (typeof crypto !== "undefined" ? crypto : null);
    var clock = options.clock || Date.now;

    if (!playerApi || typeof playerApi.create !== "function") {
      throw new Error("anonymous-player-module-unavailable");
    }

    var identity = playerApi.create(storage, cryptoApi, clock);

    // current() creates if absent, retrieves if present. Always stable for the
    // same device/storage; never mutates any other game storage.
    function current() {
      return identity.getOrCreate();
    }

    // read() never creates. Returns null when no identity exists yet.
    function read() {
      return identity.read();
    }

    // ensure() is the safe startup entry point: it never throws into the
    // caller, so a missing crypto or storage can never break app init.
    function ensure() {
      try {
        return {ok: true, identity: current()};
      } catch (error) {
        return {
          ok: false,
          reason: error && error.message ? error.message : "identity-unavailable"
        };
      }
    }

    function forDisplayName(displayName) {
      var result = ensure();
      if (!result.ok || !validPlayerId(result.identity.playerId)) {
        throw new Error(result.reason || "anonymous-player-id-invalid");
      }
      return {
        playerId: result.identity.playerId,
        displayName: String(displayName || "").trim()
      };
    }

    return {
      storageKey: STORAGE_KEY,
      current: current,
      read: read,
      ensure: ensure,
      forDisplayName: forDisplayName
    };
  }

  root.FinkAnonymousIdentity = {
    create: createAnonymousIdentity,
    validPlayerId: validPlayerId,
    storageKey: STORAGE_KEY
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FinkAnonymousIdentity;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);