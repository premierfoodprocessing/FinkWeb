/* Shared spend-before-persist gate for both Journey battle presentations. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkRescueSpendTransaction = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  function savePaid(options, recovery, run) {
    var payload = recovery.recovery || recovery;
    var match = payload.match;
    run.rescueKeys = Number(recovery.amount);
    run = options.runStore.save(run);
    options.battleStore.saveRecovery(options.snapshot, run.state, payload);
    // Clearing is last: until a verified battle readback exists, this journal
    // is the only durable copy of the already-paid move and must be retained.
    var cleared = options.runStore.clearRescueRecovery(run.playerName, recovery.reference);
    if (!cleared || !cleared.ok) throw new Error("recovery-journal-clear-failed");
    return {ok: true, paid: true, pending: true, run: run, match: match, recovered: true};
  }
  function finishServerSpend(options, entry, run) {
    var client = options.entitlementClient;
    if (!client || typeof client.spendWallet !== "function")
      return Promise.resolve({ok:false,paid:true,blocked:true,reason:"server-wallet-unavailable",
        match:entry.recovery.match,run:run});
    return Promise.resolve().then(function() {
      return client.spendWallet(1, entry.reference);
    }).then(function(result) {
      if (!result || result.ok !== true) {
        var definiteFailure = result && (result.status >= 400 && result.status < 500 ||
          result.reason && result.reason !== "network-error" && result.status == null);
        if (definiteFailure) {
          var cancelled = options.runStore.cancelServerSpend(run.playerName, entry.reference);
          if (cancelled && cancelled.ok)
            return {ok:false,paid:false,reason:result.reason || "server-spend-rejected",
              match:entry.recovery.match,run:run};
        }
        return {ok:false,paid:true,blocked:true,reason:"spend-outcome-uncertain",
          match:entry.recovery.match,run:run};
      }
      var confirmed = options.runStore.confirmServerSpend(run.playerName, entry.reference);
      if (!confirmed || !confirmed.ok)
        return {ok:false,paid:true,blocked:true,reason:"server-spend-confirmation-uncertain",
          match:entry.recovery.match,run:run};
      try { return savePaid(options, entry, run); }
      catch (error) { return {ok:false,paid:true,blocked:true,reason:"move-persistence-failed",
        error:error,match:entry.recovery.match,run:run}; }
    }).catch(function(error) {
      return {ok:false,paid:true,blocked:true,reason:"spend-outcome-uncertain",
        error:error,match:entry.recovery.match,run:run};
    });
  }
  // Both first-retry commits and reload recovery consume the same canonical
  // wallet journal. Validate all ledger and match identities before restoring
  // its payload; a matching progress string alone is never authorization.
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
        recovery.source !== "battle-rescue" || entry.source !== recovery.source ||
        !recovery.progress || recovery.progress !== expected.progress ||
        recovery.battleIdentity !== "journey:" + playerId + ":" + recovery.progress ||
        typeof recovery.matchId !== "string" || !recovery.matchId ||
        (expected.matchId && recovery.matchId !== expected.matchId) ||
        match.version !== 1 || (match.status !== "playing" && match.status !== "complete") ||
        !match.config || !match.board || typeof match.board !== "object" ||
        !match.blocked || typeof match.blocked !== "object" ||
        !match.rescueKeys || !isFinite(Number(match.rescueKeys.red)) || Number(match.rescueKeys.red) !== amount ||
        !match.rescueKeysSpent || Number(match.rescueKeysSpent.red) < 1 ||
        (match.turn !== "red" && match.turn !== "yellow") ||
        (match.status === "playing" && match.winner != null) ||
        (match.status === "complete" && ["red", "yellow", "draw"].indexOf(match.winner) === -1) ||
        !Array.isArray(match.moves) || !match.moves.length) {
      return {ok: false, reason: "recovery-record-invalid"};
    }
    var move = match.moves[match.moves.length - 1];
    var row = Number(move && move.row), column = Number(move && move.column);
    if (!move || move.side !== "red" || move.rescued !== true ||
        !Number.isInteger(row) || !Number.isInteger(column) || row < 0 || row > 8 || column < 0 || column > 8 ||
        !match.lastMove || Number(match.lastMove.row) !== row || Number(match.lastMove.column) !== column ||
        match.board[row + "-" + column] !== "red" || match.blocked[row + "-" + column] ||
        entry.reference !== "rescue:" + playerId + ":" + parts[0] + ":" + parts[1] + ":" + parts[2] + ":" + row + "-" + column) {
      return {ok: false, reason: "recovery-match-invalid"};
    }
    if (expected.amount !== undefined && Number(expected.amount) !== amount)
      return {ok: false, reason: "recovery-amount-conflict"};
    return {ok: true, recovery: recovery, amount: amount};
  }
  function recover(options) {
    options = options || {};
    var run = options.run, records = run && options.runStore.pendingRescueRecoveries(run.playerName);
    if (!records || !records.ok) return {ok: false, paid: true, reason: "recovery-read-failed"};
    if (!records.recoveries.length) return {ok: true, pending: false};
    var currentIdentity = String(options.battleIdentity || ""), currentProgress = String(options.progress || "");
    var entry = records.recoveries.filter(function(item) {
      return item.recovery && item.recovery.battleIdentity === currentIdentity && item.recovery.progress === currentProgress;
    })[0];
    // A pending debit for this player but another match/progress is a hard
    // conflict; never transplant its move into the currently loaded battle.
    if (!entry) return {ok: false, paid: true, blocked: true, reason: "recovery-identity-mismatch"};
    var playerId = options.runStore.playerIdentity(run.playerName).playerId;
    var checked = validateRecoveryEntry(entry, {playerName: run.playerName, playerId: playerId, progress: currentProgress});
    if (!checked.ok) return {ok: false, paid: true, blocked: true, reason: checked.reason};
    var recovery = checked.recovery;
    if (entry.fundingSource === "server" && entry.serverStatus !== "confirmed")
      return finishServerSpend(options, entry, run);
    try { return savePaid(options, entry, run); }
    catch (error) { return {ok: false, paid: true, blocked: true, reason: "recovery-persistence-failed", error: error, recovery: recovery}; }
  }
  function commit(options) {
    options = options || {};
    var pending = options.pending, run = options.run, match = options.match;
    if (!run || !match) return {ok: false, paid: false, reason: "missing-battle-state"};
    if (!pending) {
      run.rescueKeys = match.rescueKeys.red;
      try {
        run = options.runStore.save(run);
        options.battleStore.save(options.snapshot, run.state, match);
        return {ok: true, paid: false, run: run, match: match};
      } catch (error) { return {ok: false, paid: false, reason: "move-persistence-failed", error: error, run: run, match: match}; }
    }
    if (pending.matchId !== options.matchId) return {ok: false, paid: false, reason: "stale-match-authorization"};
    var progress = [run.state.realm, run.state.zone, run.state.battle, run.state.totalVictories].join(":");
    var playerId = options.runStore.playerIdentity(run.playerName).playerId;
    var battleIdentity = "journey:" + playerId + ":" + progress;
    pending.reference = String(pending.reference || "").replace(/^rescue:[^:]+:/, "rescue:" + playerId + ":");
    // A prior attempt may have crossed the debit write before reporting a
    // storage error. Consult the canonical journal before ever retrying spend.
    var existing = options.runStore.pendingRescueRecoveries(run.playerName);
    if (!existing || !existing.ok) return {ok: false, paid: true, reason: "recovery-read-failed", match: match, run: run};
    var prior = existing.recoveries.filter(function(item) { return item.reference === pending.reference; })[0];
    if (prior) {
      var checked = validateRecoveryEntry(prior, {playerName: run.playerName, playerId: playerId, progress: progress,
        battleIdentity: battleIdentity, matchId: pending.matchId, amount: pending.balance});
      if (!checked.ok) return {ok: false, paid: true, blocked: true, reason: checked.reason, match: match, run: run};
      if (prior.fundingSource === "server" && prior.serverStatus !== "confirmed")
        return finishServerSpend(options, prior, run);
      try { return savePaid(options, prior, run); }
      catch (error) { return {ok: false, paid: true, reason: "move-persistence-failed", error: error, run: run, match: prior.recovery.match}; }
    }
    var spend;
    try {
      spend = options.runStore.persistSpend(run.playerName, pending.balance, pending.reference,
        pending.source, pending.authorization, pending.previousMatch, {
        progress: progress, battleIdentity: battleIdentity, matchId: pending.matchId,
        fundingSource: pending.fundingSource || "local",
        availableBefore: pending.availableBefore
      });
    } catch (error) { spend = {ok: false, reason: "spend-threw", error: error}; }
    if (!spend || !spend.ok) {
      // An ambiguous wallet write can have committed despite returning failure.
      // Retain the move and resolve from the journal on the next attempt.
      var after = options.runStore.pendingRescueRecoveries(run.playerName);
      var committed = after && after.ok && after.recoveries.filter(function(item) { return item.reference === pending.reference; })[0];
      if (committed) {
        var checkedCommitted = validateRecoveryEntry(committed, {playerName: run.playerName, playerId: playerId, progress: progress,
          battleIdentity: battleIdentity, matchId: pending.matchId, amount: pending.balance});
        if (!checkedCommitted.ok) return {ok: false, paid: true, blocked: true,
          reason: checkedCommitted.reason, match: match, run: run};
        try { return savePaid(options, committed, run); }
        catch (error) { return {ok: false, paid: true, reason: "move-persistence-failed", error: error, run: run, match: committed.recovery.match}; }
      }
      if (!after || !after.ok || spend && (spend.ambiguous || spend.reason === "spend-threw")) {
        // The debit may have committed while verification is unavailable.
        // Never roll back this move or report it unpaid on ambiguous evidence.
        return {ok: false, paid: true, blocked: true, reason: "spend-outcome-uncertain",
          error: spend && spend.error, match: match, run: run};
      }
      return {ok: false, paid: false, reason: spend && spend.reason || "spend-failed", match: pending.previousMatch, run: run};
    }
    pending.spendApplied = true;
    pending.balance = spend.balance;
    var entry = {reference: pending.reference, amount: spend.balance, source: pending.source, recovery: spend.recovery};
    if (spend.serverPending) return finishServerSpend(options, entry, run);
    if (!entry.recovery) return {ok: false, paid: true, reason: "recovery-journal-missing", match: match, run: run};
    try { return savePaid(options, entry, run); }
    catch (error) { return {ok: false, paid: true, reason: "move-persistence-failed", error: error, run: run, match: entry.recovery.match}; }
  }
  return {commit: commit, recover: recover};
});
