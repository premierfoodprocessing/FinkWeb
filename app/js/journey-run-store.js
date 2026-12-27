/* Experimental shell Journey progress. Never overwrites legacy Journey records. */
(function(root, factory) {
  var api = factory(root.FinkJourneyStore || (typeof require === "function" ? require("./journey-store.js") : null), root.FinkKeyBalanceStore || (typeof require === "function" ? require("./key-balance-store.js") : null), root.FinkHeroStore || (typeof require === "function" ? require("./hero-store.js") : null), root.FinkGameCore || (typeof require === "function" ? require("./game-core.js") : null), root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkJourneyRunStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(journey, keyBalanceApi, heroStoreApi, gameCore, root) {
  "use strict";
  var KEY = "fink.refactor.journey-run.v1";
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function keys(value, fallback) { value = Number(value); return isNaN(value) ? Math.max(0, Number(fallback) || 0) : Math.max(0, value); }
  function next(state) {
    var nextState = copy(state);
    nextState.totalVictories += 1;
    nextState.battle += 1;
    if (nextState.battle >= 1) { nextState.battle = 0; nextState.zone += 1; }
    if (nextState.zone >= 15) { nextState.zone = 0; nextState.realm += 1; nextState.realmsCompleted += 1; }
    return journey.normalizeState(nextState, nextState.playerName);
  }
  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    var walletUnsafeRuns = typeof WeakSet === "function" ? new WeakSet() : null;
    function markWalletUnsafe(run, error) {
      run.rescueKeys = 0;
      run.walletReadFailed = true;
      run.walletReadError = error && error.code || "wallet-read-failed";
      if (walletUnsafeRuns) walletUnsafeRuns.add(run);
      return run;
    }
    function load(snapshot) {
      var fallback = {version: 1, playerName: snapshot.playerName, base: copy(snapshot.state), state: copy(snapshot.state), rescueKeys: keys(snapshot.keys), attempts: 0, rewardedRealms: {}};
      try {
        var stored = JSON.parse(storage && storage.getItem(KEY) || "null"), runs = stored && stored.version === 2 && stored.runs ? stored.runs : {};
        if (stored && stored.version === 1 && stored.playerName === fallback.playerName && stored.state) runs[String(stored.playerName).trim().toLowerCase()] = stored;
        var run = runs[String(fallback.playerName || "").trim().toLowerCase()] || fallback;
        run.rescueKeys = keys(run.rescueKeys, fallback.rescueKeys);
        run.rewardedRealms = run.rewardedRealms && typeof run.rewardedRealms === "object" ? run.rewardedRealms : {};
        // A run snapshot is not balance evidence. Reconcile only from the
        // canonical ledger or independently validated legacy/profile/hero data.
        if (run.playerName) {
          if (!keyBalanceApi) { var missingWallet = new Error("wallet-api-unavailable"); missingWallet.code = "wallet-api-unavailable"; throw missingWallet; }
          var storeApi = keyBalanceApi.create(storage);
          run.rescueKeys = typeof storeApi.available === "function" ? storeApi.available(run.playerName) : storeApi.reconcile(run.playerName);
        }
        return run;
      } catch (error) {
        // A fallback is useful for displaying Journey progress, but must never
        // become a wallet snapshot that can later reconcile or overwrite keys.
        return markWalletUnsafe(fallback, error);
      }
    }
    function save(run, realmCompletion) {
      if (!run || run.walletReadFailed || walletUnsafeRuns && walletUnsafeRuns.has(run)) {
        var unreadable = new Error("journey-wallet-read-failed");
        unreadable.code = run && run.walletReadError || "wallet-read-failed";
        throw unreadable;
      }
      if (run.playerName && !keyBalanceApi) { var missingWallet = new Error("wallet-api-unavailable"); missingWallet.code = "wallet-api-unavailable"; throw missingWallet; }
      if (keyBalanceApi && run.playerName) {
        var balanceStore = keyBalanceApi.create(storage);
        // Loading and saving both omit run.rescueKeys as a fallback: an absent
        // wallet entry starts only from validated evidence, or safely at zero.
        var canonical = typeof balanceStore.available === "function" ? balanceStore.available(run.playerName) : balanceStore.reconcile(run.playerName);
        // Canonical balance is authoritative. Never let a stale or untrusted
        // Journey snapshot inflate or reduce the wallet. Only explicit
        // authorised operations may change the canonical balance.
        run.rescueKeys = canonical;
      }
      if (heroStoreApi && run.playerName) {
        var heroResult = heroStoreApi.create(storage).saveProgress(run.state, run.rescueKeys, run.playerName);
        if (heroResult && heroResult.ok === false) throw new Error(heroResult.reason || "hero-progress-save-failed");
      }
      var stored = JSON.parse(storage && storage.getItem(KEY) || "null"), runs = stored && stored.version === 2 && stored.runs ? stored.runs : {};
      var realmCompletions = stored && stored.version === 2 && stored.realmCompletions ? stored.realmCompletions : {};
      if (realmCompletion) {
        var playerId = keyBalanceApi.create(storage).playerIdentity(run.playerName).playerId;
        var realm = Number(realmCompletion.realm);
        var expectedReference = "journey-realm:" + playerId + ":" + String(realm);
        if (realmCompletion.playerId !== playerId || !Number.isInteger(realm) || realm < 1 ||
            realmCompletion.reference !== expectedReference) {
          var invalidCompletion = new Error("invalid-journey-realm-completion");
          invalidCompletion.code = "invalid-journey-realm-completion";
          throw invalidCompletion;
        }
        realmCompletions[playerId] = realmCompletions[playerId] &&
          typeof realmCompletions[playerId] === "object" ? realmCompletions[playerId] : {};
        realmCompletions[playerId][String(realm)] = {
          playerId: playerId, realm: realm, reference: expectedReference,
          completedAt: realmCompletion.completedAt || new Date().toISOString()
        };
      }
      runs[String(run.playerName || "").trim().toLowerCase()] = run;
      if (!storage) throw new Error("journey-run-storage-unavailable");
      var serialized = JSON.stringify({version: 2, runs: runs, realmCompletions: realmCompletions}), writeError = null;
      try { storage.setItem(KEY, serialized); } catch (error) { writeError = error; }
      var saved;
      try { saved = storage.getItem(KEY); } catch (error) { throw new Error("journey-run-write-readback-failed"); }
      if (saved !== serialized) { var failure = new Error("journey-run-write-failed"); failure.cause = writeError; throw failure; }
      return run;
    }
    function persistSpend(name, amount, reference, source, validatedAction, sourceMatch, recoveryIdentity) {
      // Only an unforgeable result from game-core's successful rescue path can
      // authorize this trusted low-level wallet primitive. Strings alone are
      // descriptive metadata, never authorization.
      var requestedBalance = Number(amount);
      // Browser scripts load synchronously in page order, so Game Core may
      // appear after this store. Resolve it at call time, retaining the
      // captured CommonJS dependency as a fallback for isolated consumers.
      var currentGameCore = root && root.FinkGameCore || gameCore;
      var playerId;
      try { playerId = keyBalanceApi && keyBalanceApi.create(storage).playerIdentity(name).playerId; }
      catch (error) { return {ok: false, applied: false, reason: error.code || "wallet-identity-unavailable"}; }
      reference = String(reference || "").replace(/^rescue:[^:]+:/, "rescue:" + playerId + ":");
      if (!isFinite(requestedBalance) || requestedBalance < 0) {
        return {ok: false, applied: false, reason: "invalid-spend"};
      }
      if (!keyBalanceApi || !name || !currentGameCore || !currentGameCore.consumeValidatedRescueResult ||
          !validatedAction || !validatedAction.event || validatedAction.event.side !== "red" ||
          !currentGameCore.isValidatedRescueResult(validatedAction, sourceMatch) ||
          requestedBalance !== Number(validatedAction.state.rescueKeys.red)) {
        return {ok: false, applied: false, reason: "unauthorized-rescue"};
      }
      var battleApi = root && root.FinkJourneyBattleStore;
      var live = battleApi && battleApi.runtime && battleApi.runtime.get();
      var identity = recoveryIdentity || live && {progress: live.progress, matchId: live.session && live.session.activeMatchId};
      // A real Game Core result is not enough: it must be the action currently
      // installed in the shared live Journey session for this hero/progress.
      if (!live || !live.session || live.session.active !== validatedAction.state ||
          String(live.playerName || "").trim().toLowerCase() !== String(name).trim().toLowerCase() ||
          !identity.matchId || live.session.activeMatchId !== identity.matchId ||
          live.progress !== identity.progress ||
          String(sourceMatch.config && sourceMatch.config.players.red.name || "").trim().toLowerCase() !== String(name).trim().toLowerCase())
        return {ok: false, applied: false, reason: "inactive-battle-rescue"};
      // Store the exact core-produced rescued match beside the canonical debit;
      // this is the durable recovery point if a later battle write fails.
      recoveryIdentity = recoveryIdentity || {};
      var progress = keyBalanceApi && recoveryIdentity.progress;
      var recovery = progress && recoveryIdentity.battleIdentity ? {
        version: 1, playerId: playerId, playerName: String(name).trim(), reference: String(reference || "").trim(),
        source: String(source || "").trim(), progress: String(progress),
        battleIdentity: String(recoveryIdentity.battleIdentity),
        matchId: recoveryIdentity.matchId || null, match: copy(validatedAction.state)
      } : null;
      var balanceStore = keyBalanceApi.create(storage);
      var localBalance = balanceStore.reconcile(name);
      var fundingSource, availableBefore;
      if (recoveryIdentity && recoveryIdentity.fundingSource === "server") {
        fundingSource = "server";
        availableBefore = recoveryIdentity.availableBefore;
      } else if (localBalance >= 1) {
        fundingSource = "local";
        availableBefore = balanceStore.available(name);
      } else if (balanceStore.serverBalance(name) >= 1) {
        fundingSource = "server";
        availableBefore = balanceStore.available(name);
      } else {
        fundingSource = "local";
        availableBefore = localBalance;
      }
      var result = balanceStore.spend(name, amount, reference, source, recovery,
        validatedAction, sourceMatch, Object.assign({}, identity, {
          fundingSource: fundingSource,
          availableBefore: availableBefore
        }));
      if (result.ok && recovery) result.recovery = recovery;
      if (result.alreadyApplied) result.ok = false;
      return result;
    }
    function pendingRescueRecoveries(name) {
      return keyBalanceApi ? keyBalanceApi.create(storage).pendingRescueRecoveries(name) : {ok: false, recoveries: []};
    }
    function clearRescueRecovery(name, reference) {
      return keyBalanceApi ? keyBalanceApi.create(storage).clearRescueRecovery(name, reference) : {ok: false};
    }
    function confirmServerSpend(name, reference) {
      return keyBalanceApi ? keyBalanceApi.create(storage).confirmServerSpend(name, reference) : {ok:false};
    }
    function cancelServerSpend(name, reference) {
      return keyBalanceApi ? keyBalanceApi.create(storage).cancelServerSpend(name, reference) : {ok:false};
    }
    function recordResult(run, winner, rescueKeys, completedMatch) {
      var currentGameCore = root && root.FinkGameCore || gameCore;
      var battleApi = root && root.FinkJourneyBattleStore;
      var live = battleApi && battleApi.runtime && battleApi.runtime.get();
      if (!completedMatch || !live || !live.session || live.session.active !== completedMatch ||
          String(live.playerName || "").trim().toLowerCase() !== String(run.playerName || "").trim().toLowerCase() ||
          live.progress !== [run.state.realm, run.state.zone, run.state.battle, run.state.totalVictories].join(":") ||
          !currentGameCore || !currentGameCore.validateCompletedMatch || !currentGameCore.validateCompletedMatch(completedMatch) ||
          completedMatch.winner !== winner)
        throw Object.assign(new Error("unauthorized-journey-result"), {code: "unauthorized-journey-result"});
      var nextRun = copy(run);
      nextRun.attempts = (nextRun.attempts || 0) + 1;
      nextRun.rescueKeys = keys(rescueKeys, nextRun.rescueKeys);
      nextRun.rewardedRealms = nextRun.rewardedRealms && typeof nextRun.rewardedRealms === "object" ? nextRun.rewardedRealms : {};
      var realmCompletion = null;
      if (winner === "red") {
        nextRun.state = next(nextRun.state);
        var completedVictory = Number(nextRun.state.totalVictories) || 0;
        var redPlayer = completedMatch.config && completedMatch.config.players &&
          completedMatch.config.players.red;
        var rewards = [];
        if (redPlayer && redPlayer.kind === "human" &&
            Number(completedMatch.rescueKeysSpent && completedMatch.rescueKeysSpent.red) === 0) {
          rewards.push({amount: 1, source: "journey-clean-win",
            reference: "journey-win:" + completedVictory});
        }
        var completedRealm = Number(run.state.realm);
        var crossedRealmBoundary = nextRun.state.realmsCompleted === Number(run.state.realmsCompleted) + 1 &&
          nextRun.state.realm === completedRealm + 1 && Number(run.state.zone) === 14 &&
          Number(run.state.battle) === 0;
        if (crossedRealmBoundary) {
          var identity = keyBalanceApi.create(storage).playerIdentity(nextRun.playerName);
          var realmReference = "journey-realm:" + identity.playerId + ":" + String(completedRealm);
          realmCompletion = {playerId: identity.playerId, realm: completedRealm, reference: realmReference};
        }
        if (rewards.length) {
          if (!keyBalanceApi) {
            var unavailable = new Error("journey-reward-unavailable");
            unavailable.code = "journey-reward-unavailable";
            throw unavailable;
          }
          var pid = keyBalanceApi.create(storage).playerIdentity(nextRun.playerName).playerId;
          var bs = keyBalanceApi.create(storage);
          for (var rewardIndex = 0; rewardIndex < rewards.length; rewardIndex += 1) {
            var reward = rewards[rewardIndex];
            var reference = reward.source === "journey-clean-win" ?
              reward.reference.replace(/^journey-win:/, "journey-win:" + pid + ":") : reward.reference;
            var applied = bs.applyReward(nextRun.playerName, reward.amount, reference,
              reward.source, {match: completedMatch, victory: completedVictory, realm: reward.realm});
            if (!applied || !applied.ok || applied.applied !== true && applied.alreadyApplied !== true) {
              // Do not persist advanced progress after a failed wallet write.
              // Stable reward references let retries recover partial payouts.
              var rewardFailure = new Error("journey-reward-failed");
              rewardFailure.code = "journey-reward-failed";
              rewardFailure.walletReason = applied && applied.reason || "reward-not-confirmed";
              throw rewardFailure;
            }
            nextRun.rescueKeys = applied.balance;
          }
        }
      }
      return save(nextRun, realmCompletion);
    }
    // A completed board may be replayed after reload when result persistence
    // was interrupted. Match its original Journey position against the latest
    // saved run before advancing, so view switches and retries cannot award it
    // twice. A blocked paid recovery is never eligible for result recording.
    function recordMatchResult(run, winner, rescueKeys, expectedProgress, blocked, completedMatch) {
      if (blocked) return {ok: false, blocked: true, recorded: false, run: run};
      if (!completedMatch || completedMatch.winner !== winner)
        return {ok: false, recorded: false, reason: "unauthorized-journey-result", run: run};
      var snapshot = {playerName: run.playerName, keys: run.rescueKeys, state: run.state};
      var latest = load(snapshot);
      var currentProgress = [latest.state.realm, latest.state.zone, latest.state.battle, latest.state.totalVictories].join(":");
      if (currentProgress !== String(expectedProgress || ""))
        return {ok: true, recorded: false, alreadyRecorded: true, run: latest};
      try { return {ok: true, recorded: true, run: recordResult(latest, winner, rescueKeys, completedMatch)}; }
      catch (error) {
        // Do not let a wallet failure escape as a successful completion; the
        // caller can keep the terminal board and report this explicit failure.
        return {ok: false, recorded: false, reason: error.code || error.message || "journey-result-save-failed",
          detail: error.walletReason || error.message || "Journey result could not be saved", run: latest};
      }
    }
    return {load: load, save: save, recordResult: recordResult, recordMatchResult: recordMatchResult, persistSpend: persistSpend,
      playerIdentity: function(name) { return keyBalanceApi.create(storage).playerIdentity(name); },
      realmCompletion: function(name, realm) {
        var identity = keyBalanceApi.create(storage).playerIdentity(name);
        var stored = JSON.parse(storage && storage.getItem(KEY) || "null");
        var completion = stored && stored.version === 2 && stored.realmCompletions &&
          stored.realmCompletions[identity.playerId] &&
          stored.realmCompletions[identity.playerId][String(Number(realm))];
        if (!completion || completion.playerId !== identity.playerId ||
            completion.realm !== Number(realm) ||
            completion.reference !== "journey-realm:" + identity.playerId + ":" + String(Number(realm))) return null;
        return copy(completion);
      },
      pendingRescueRecoveries: pendingRescueRecoveries, clearRescueRecovery: clearRescueRecovery,
      confirmServerSpend: confirmServerSpend, cancelServerSpend: cancelServerSpend};
  }
  return {KEY: KEY, create: create, next: next};
});
