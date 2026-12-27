/* Classic-mode rescue spend coordinator. Mirrors the Journey rescue-spend-transaction
   pattern but is scoped to Classic matches only: source "classic-rescue", durable
   matchUid identity, both red and yellow rescue sides, and match-store persistence.
   The Journey coordinator (rescue-spend-transaction.js) is intentionally untouched. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkClassicRescueTransaction = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";

  // Persists the rescued match and clears the wallet-side recovery journal.
  // Match persistence happens first; journal clear happens second. If the process
  // crashes between them, the journal entry survives and recovery will re-persist
  // the (idempotent) match on the next attempt. The journal is never treated as
  // absent evidence that a debit did not occur.
  function savePaid(options, recovery, keyBalanceStore, matchStore, savedMatches, balance) {
    var payload = recovery.recovery || recovery;
    var match = payload.match;
    var persisted;
    // The caller owns the saved-match key.  It must install the recovered
    // board and verify the write before this durable debit evidence is cleared.
    if (typeof options.persistRecoveredMatch === "function") {
      persisted = options.persistRecoveredMatch(match);
      if (!persisted || persisted.ok !== true)
        throw new Error((persisted && persisted.reason) || "recovery-match-persistence-failed");
    } else if (matchStore && typeof matchStore.save === "function") {
      // Compatibility for transaction-only callers. The Classic view always
      // supplies the verified persister above.
      matchStore.save(savedMatches || {});
    }
    var cleared = keyBalanceStore.clearRescueRecovery(payload.playerName, payload.reference);
    if (!cleared || !cleared.ok) throw new Error("recovery-journal-clear-failed");
    return {ok: true, paid: true, pending: true, match: match, recovered: true, balance: balance};
  }
  function finishServerSpend(options, entry, keyBalanceStore, matchStore, savedMatches) {
    var client = options.entitlementClient;
    if (!client || typeof client.spendWallet !== "function")
      return Promise.resolve({ok:false,paid:true,blocked:true,reason:"server-wallet-unavailable"});
    return Promise.resolve().then(function() {
      return client.spendWallet(1, entry.reference);
    }).then(function(result) {
      if (!result || result.ok !== true) {
        var definiteFailure = result && (result.status >= 400 && result.status < 500 ||
          result.reason && result.reason !== "network-error" && result.status == null);
        if (definiteFailure) {
          var cancelled = keyBalanceStore.cancelServerSpend(entry.recovery.playerName, entry.reference);
          if (cancelled && cancelled.ok)
            return {ok:false,paid:false,reason:result.reason || "server-spend-rejected",
              match:entry.recovery.match};
        }
        return {ok:false,paid:true,blocked:true,reason:"spend-outcome-uncertain",
          match:entry.recovery.match};
      }
      var confirmed = keyBalanceStore.confirmServerSpend(entry.recovery.playerName, entry.reference);
      if (!confirmed || !confirmed.ok)
        return {ok:false,paid:true,blocked:true,reason:"server-spend-confirmation-uncertain",
          match:entry.recovery.match};
      try {
        return savePaid(options, entry, keyBalanceStore, matchStore, savedMatches, entry.amount);
      } catch (error) {
        return {ok:false,paid:true,blocked:true,reason:"move-persistence-failed",error:error,
          match:entry.recovery.match};
      }
    }).catch(function(error) {
      return {ok:false,paid:true,blocked:true,reason:"spend-outcome-uncertain",error:error,
        match:entry.recovery.match};
    });
  }

  function validateRecoveryEntry(entry, expected) {
    expected = expected || {};
    if (!entry || !entry.recovery) return {ok: false, reason: "recovery-record-missing"};
    var recovery = entry.recovery, match = recovery.match;
    var playerName = String(expected.playerName || "").trim();
    var playerId = String(expected.playerId || "");
    var parts = String(expected.progress || recovery.progress || "").split(":");
    var amount = Number(entry.amount);
    if (!match || typeof match !== "object" || !isFinite(amount) || amount < 0 ||
        recovery.version !== 1 ||
        !/^[0-9a-f]{32}$/.test(playerId) || recovery.playerId !== playerId ||
        recovery.reference !== entry.reference || !entry.reference ||
        recovery.source !== "classic-rescue" || entry.source !== recovery.source ||
        !recovery.progress || recovery.progress !== expected.progress ||
        recovery.battleIdentity !== "classic:" + playerId + ":" + recovery.progress ||
        typeof recovery.matchUid !== "string" || !recovery.matchUid ||
        (expected.matchUid && recovery.matchUid !== expected.matchUid) ||
        match.version !== 1 || (match.status !== "playing" && match.status !== "complete") ||
        !match.config || !match.board || typeof match.board !== "object" ||
        !match.blocked || typeof match.blocked !== "object" ||
        !match.rescueKeys || typeof match.rescueKeys !== "object" ||
        !match.rescueKeysSpent || typeof match.rescueKeysSpent !== "object" ||
        (match.turn !== "red" && match.turn !== "yellow") ||
        (match.status === "playing" && match.winner != null) ||
        (match.status === "complete" && ["red", "yellow", "draw"].indexOf(match.winner) === -1) ||
        !Array.isArray(match.moves) || !match.moves.length) {
      return {ok: false, reason: "recovery-record-invalid"};
    }
    var side = String(recovery.side || "");
    if (side !== "red" && side !== "yellow") return {ok: false, reason: "recovery-record-invalid"};
    var rescueKeys = match.rescueKeys && match.rescueKeys;
    if (!rescueKeys || !isFinite(Number(rescueKeys[side])) || Number(rescueKeys[side]) !== amount) {
      return {ok: false, reason: "recovery-record-invalid"};
    }
    var rescueKeysSpent = match.rescueKeysSpent && match.rescueKeysSpent;
    if (!rescueKeysSpent || !isFinite(Number(rescueKeysSpent[side])) || Number(rescueKeysSpent[side]) < 1) {
      return {ok: false, reason: "recovery-record-invalid"};
    }
    var move = match.moves[match.moves.length - 1];
    var row = Number(move && move.row), column = Number(move && move.column);
    if (!move || move.side !== side || move.rescued !== true ||
        !Number.isInteger(row) || !Number.isInteger(column) || row < 0 || row > 8 || column < 0 || column > 8 ||
        !match.lastMove || Number(match.lastMove.row) !== row || Number(match.lastMove.column) !== column ||
        match.board[row + "-" + column] !== side) {
      return {ok: false, reason: "recovery-match-invalid"};
    }
    if (expected.amount !== undefined && Number(expected.amount) !== amount)
      return {ok: false, reason: "recovery-amount-conflict"};
    var expectedReference = "classic-rescue:" + playerId + ":" + recovery.matchUid + ":" +
      (recovery.round || 0) + ":" + row + "-" + column;
    if (entry.reference !== expectedReference) {
      return {ok: false, reason: "recovery-match-invalid"};
    }
    return {ok: true, recovery: recovery, amount: amount};
  }

  async function recover(options) {
    options = options || {};
    var keyBalanceStore = options.keyBalanceStore;
    if (!keyBalanceStore) return {ok: false, paid: true, reason: "recovery-read-failed"};
    var playerName = String(options.playerName || "").trim();
    var progress = String(options.progress || "");
    var matchUid = String(options.matchUid || "");
    var records = keyBalanceStore.pendingRescueRecoveries(playerName);
    if (!records || !records.ok) return {ok: false, paid: true, reason: "recovery-read-failed"};
    if (!records.recoveries.length) return {ok: true, pending: false};
    var entry = records.recoveries.filter(function(item) {
      return item.recovery && item.recovery.matchUid === matchUid && item.recovery.progress === progress;
    })[0];
    if (!entry) return {ok: false, paid: true, blocked: true, reason: "recovery-identity-mismatch"};
    var playerId = keyBalanceStore.playerIdentity(playerName).playerId;
    var checked = validateRecoveryEntry(entry, {playerName: playerName, playerId: playerId, progress: progress, matchUid: matchUid});
    if (!checked.ok) return {ok: false, paid: true, blocked: true, reason: checked.reason};
    var recovery = checked.recovery;
    if (entry.fundingSource === "server" && entry.serverStatus !== "confirmed") {
      return finishServerSpend(options, entry, keyBalanceStore, options.matchStore, options.savedMatches);
    }
    try { return savePaid(options, entry, keyBalanceStore, options.matchStore, options.savedMatches, entry.amount); }
    catch (error) { return {ok: false, paid: true, blocked: true, reason: "recovery-persistence-failed", error: error, recovery: recovery}; }
  }

  function copy(value) { return JSON.parse(JSON.stringify(value)); }

  async function commit(options) {
    options = options || {};
    var pending = options.pending, match = options.match, keyBalanceStore = options.keyBalanceStore;
    if (!keyBalanceStore || !match) return {ok: false, paid: false, reason: "missing-battle-state"};
    if (!pending) return {ok: false, paid: false, reason: "missing-pending-rescue"};
    if (pending.matchUid !== match.matchUid) return {ok: false, paid: false, reason: "stale-match-authorization"};
    var progress = "classic:" + (match.config && match.config.mode || "classic") + ":" + (pending.round || 0);
    var playerName = String(pending.playerName || "").trim();
    var playerId = keyBalanceStore.playerIdentity(playerName).playerId;
    pending.reference = String(pending.reference || "").replace(/^classic-rescue:[^:]+:/, "classic-rescue:" + playerId + ":");
    var classicIdentity = "classic:" + playerId + ":" + progress;
    // Build the recovery payload that the wallet journal will store. This is the
    // durable evidence that authorizes recovery after a reload or ambiguous write.
    var recovery = {
      version: 1, playerId: playerId, playerName: playerName, reference: pending.reference,
      source: "classic-rescue", progress: progress,
      battleIdentity: classicIdentity, matchUid: pending.matchUid,
      match: copy(pending.authorization.state),
      side: pending.side, round: pending.round || 0
    };
    // Attempt the spend first. spend() handles idempotency via its own ledger:
    // a repeat call with the same reference returns alreadyApplied without
    // debiting again.
    var spend;
    try {
      spend = keyBalanceStore.spend(playerName, pending.balance, pending.reference,
        pending.source, recovery, pending.authorization, pending.sourceMatch, {
          mode: "classic", progress: progress, battleIdentity: classicIdentity,
          matchId: pending.matchUid, matchUid: pending.matchUid,
          round: pending.round || 0, side: pending.side,
          fundingSource: pending.fundingSource || "local",
          availableBefore: pending.availableBefore
        });
    } catch (error) { spend = {ok: false, reason: "spend-threw", error: error}; }
    if (spend && spend.ok) {
      if (spend.alreadyApplied) {
        // Debit was already applied in a prior call: find the recovery record
        // and complete match persistence (which may have failed previously).
        var after = keyBalanceStore.pendingRescueRecoveries(playerName);
        var committed = after && after.ok && after.recoveries.filter(function(item) { return item.reference === pending.reference; })[0];
        if (committed) {
          var checked = validateRecoveryEntry(committed, {playerName: playerName, playerId: playerId, progress: progress,
            battleIdentity: classicIdentity, matchUid: pending.matchUid, amount: committed.amount});
          if (!checked.ok) return Promise.resolve({ok: false, paid: true, blocked: true, reason: checked.reason, match: match});
          if (committed.fundingSource === "server" && committed.serverStatus !== "confirmed")
            return finishServerSpend(options, committed, keyBalanceStore, options.matchStore, options.savedMatches);
          try { return Promise.resolve(savePaid(options, committed, keyBalanceStore, options.matchStore, options.savedMatches, committed.amount)); }
          catch (error) { return Promise.resolve({ok: false, paid: true, blocked: true, reason: "move-persistence-failed", error: error, match: match}); }
        }
        // No pending recovery journal means the debit and persistence completed
        // earlier; an idempotent retry is a safe no-op (do not double-debit).
        return Promise.resolve({ok: true, paid: true, alreadyApplied: true, recovered: false, match: match, balance: spend.balance});
      }
      pending.spendApplied = true;
      pending.balance = spend.balance;
      var entry = {reference: pending.reference, amount: spend.balance, source: pending.source, recovery: recovery};
      if (!entry.recovery) return Promise.resolve({ok: false, paid: true, reason: "recovery-journal-missing", match: match});
      if (spend.serverPending)
        return finishServerSpend(options, entry, keyBalanceStore, options.matchStore, options.savedMatches);
      try { return Promise.resolve(savePaid(options, entry, keyBalanceStore, options.matchStore, options.savedMatches, spend.balance)); }
      catch (error) { return Promise.resolve({ok: false, paid: true, blocked: true, reason: "move-persistence-failed", error: error, match: match}); }
    }
    // Spend failed — definite non-application: spend() returned without applying
    // and without ambiguity — the debit definitely did not occur.
    if (spend && spend.applied === false && !spend.ambiguous && spend.reason !== "spend-threw") {
      return Promise.resolve({ok: false, paid: false, reason: spend.reason, match: pending.previousMatch});
    }
    // Uncertain outcomes: ambiguous write, spend threw, or recovery journal
    // unreadable after a possible write. Never treat missing recovery evidence
    // as proof the debit did not occur.
    var after = keyBalanceStore.pendingRescueRecoveries(playerName);
    var committed = after && after.ok && after.recoveries.filter(function(item) { return item.reference === pending.reference; })[0];
    if (committed) {
      var checkedCommitted = validateRecoveryEntry(committed, {playerName: playerName, playerId: playerId, progress: progress,
        battleIdentity: classicIdentity, matchUid: pending.matchUid, amount: pending.balance});
      if (!checkedCommitted.ok) return Promise.resolve({ok: false, paid: true, blocked: true,
        reason: checkedCommitted.reason, match: match});
      try { return Promise.resolve(savePaid(options, committed, keyBalanceStore, options.matchStore, options.savedMatches, committed.amount)); }
      catch (error) { return Promise.resolve({ok: false, paid: true, blocked: true, reason: "move-persistence-failed", error: error, match: match}); }
    }
    return Promise.resolve({ok: false, paid: true, blocked: true, reason: "spend-outcome-uncertain",
      error: spend && spend.error, match: match});
  }
  return {commit: commit, recover: recover};
});
