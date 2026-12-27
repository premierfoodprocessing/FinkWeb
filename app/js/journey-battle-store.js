/* Saved live battle for the refactored Journey preview. Legacy Journey data is never touched. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkJourneyBattleStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  var KEY = "fink.refactor.journey-battle.v1";
  var liveRuntime = null;
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function progressKey(state) { return [state.realm, state.zone, state.battle, state.totalVictories].join(":"); }
  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
  function load(snapshot, state) {
      try {
        var record = JSON.parse(storage && storage.getItem(KEY) || "null");
        var id = String(snapshot.playerName || "").trim().toLowerCase(), entry = record && record.version === 2 && record.battles ? record.battles[id] : record;
        if (!entry || entry.playerName !== (snapshot.playerName || "") || entry.progress !== progressKey(state) || !entry.match || (entry.match.status === "complete" && !entry.recovery)) {
          console.log("[FINK BATTLE STORE] LOAD MISS", {
            player: snapshot.playerName,
            expectedProgress: progressKey(state),
            entry: entry
          });
          return null;
        }
        console.log("[FINK BATTLE STORE] LOAD HIT", {
          player: snapshot.playerName,
          progress: entry.progress,
          status: entry.match.status,
          moves: Array.isArray(entry.match.moves) ? entry.match.moves.length : "unknown",
          board: entry.match.board
        });
        return copy(entry.match);
      } catch (error) { return null; }
    }
    function save(snapshot, state, match) {
      if (!storage || !match || match.status === "complete") return match;
      var record = JSON.parse(storage.getItem(KEY) || "null"), battles = record && record.version === 2 && record.battles ? record.battles : {};
      battles[String(snapshot.playerName || "").trim().toLowerCase()] = {version: 1, playerName: snapshot.playerName || "", progress: progressKey(state), match: copy(match)};
      storage.setItem(KEY, JSON.stringify({version: 2, battles: battles}));
      console.log("[FINK BATTLE STORE] SAVE", {
        player: snapshot.playerName,
        progress: progressKey(state),
        status: match.status,
        moves: Array.isArray(match.moves) ? match.moves.length : "unknown",
        board: match.board
      });
      return match;
    }
    // Paid rescues need a durable write even when the move ends the match;
    // only clear their debit-side recovery record after this exact payload
    // can be read back under the same player and Journey progress.
    function saveRecovery(snapshot, state, recovery) {
      if (!storage || !snapshot || !state || !recovery || !recovery.match ||
          recovery.playerName !== (snapshot.playerName || "") || recovery.progress !== progressKey(state))
        throw new Error("recovery-identity-mismatch");
      var record = JSON.parse(storage.getItem(KEY) || "null"), battles = record && record.version === 2 && record.battles ? record.battles : {};
      var id = String(snapshot.playerName || "").trim().toLowerCase();
      battles[id] = {version: 1, playerName: snapshot.playerName || "", progress: progressKey(state), recovery: true, match: copy(recovery.match)};
      var serialized = JSON.stringify({version: 2, battles: battles});
      storage.setItem(KEY, serialized);
      var saved = JSON.parse(storage.getItem(KEY) || "null"), entry = saved && saved.battles && saved.battles[id];
      if (!entry || entry.playerName !== (snapshot.playerName || "") || entry.progress !== progressKey(state) || entry.recovery !== true ||
          JSON.stringify(entry.match) !== JSON.stringify(recovery.match)) throw new Error("recovery-battle-verification-failed");
      return copy(entry.match);
    }
    function clear(snapshot) {
      if (!storage) return;
      if (!snapshot) { storage.removeItem(KEY); return; }
      var record = JSON.parse(storage.getItem(KEY) || "null"), battles = record && record.version === 2 && record.battles ? record.battles : {};
      delete battles[String(snapshot.playerName || "").trim().toLowerCase()];
      storage.setItem(KEY, JSON.stringify({version: 2, battles: battles}));
    }
    return {load: load, save: save, saveRecovery: saveRecovery, clear: clear};
  }
  return {
    KEY: KEY,
    create: create,
    progressKey: progressKey,
    runtime: {
      get: function() { return liveRuntime; },
      set: function(value) { liveRuntime = value; return value; },
      clear: function() { liveRuntime = null; }
    }
  };
});
