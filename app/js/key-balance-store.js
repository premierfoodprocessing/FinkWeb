/* Canonical, versioned Rescue Key balances for the refactored shell. */
(function(root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkKeyBalanceStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(root) {
  "use strict";
  var KEY = "fink.refactor.key-balances.v2";
  var VERSION = 1;
  var serverBalanceCache = Object.create(null);
  var serverBalanceRequests = Object.create(null);
  var identityApi = root.FinkAnonymousIdentity ||
    (typeof require === "function" ? require("./anonymous-identity.js") : null);
  function profileId(name) { return String(name || "").trim().toLowerCase(); }
  function resolveIdentity(name, storage) {
    if (!identityApi || typeof identityApi.create !== "function") throw storeError("wallet-identity-unavailable");
    var identity = identityApi.create({storage: storage}).forDisplayName(name);
    if (!identityApi.validPlayerId(identity.playerId)) throw storeError("wallet-player-id-invalid");
    return identity;
  }
  function number(value) { value = Number(value); return isFinite(value) ? Math.max(0, value) : 0; }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function record(value) { return !!value && typeof value === "object" && !Array.isArray(value); }
  function parse(raw, fallback) { try { var value = JSON.parse(raw || "null"); return record(value) ? value : fallback; } catch (error) { return fallback; } }
  function storeError(reason, cause) {
    var error = new Error(reason);
    error.code = reason;
    if (cause) error.cause = cause;
    return error;
  }
  function emptyStore() { return {version: VERSION, players: {}, appliedRewards: {}, appliedSpends: {}}; }
  function dispatchWalletChange(name, changeType, balance) {
    try {
      if (root && root.document && typeof root.document.dispatchEvent === "function") {
        var id;
        try { id = resolveIdentity(name, storage).playerId; }
        catch (error) { id = profileId(name); }
        var ce = new CustomEvent("fink:wallet-changed", {
          detail: {
            playerName: String(name || "").trim(),
            playerId: id,
            available: balance,
            change: changeType,
            timestamp: new Date().toISOString()
          }
        });
        root.document.dispatchEvent(ce);
      }
    } catch (error) {}
  }
  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    function validPlayers(players) {
      return record(players) && Object.keys(players).every(function(id) {
        var player = players[id];
        return identityApi && identityApi.validPlayerId(id) && record(player) &&
          player.playerId === id && typeof player.displayName === "string" &&
          typeof player.keys === "number" && isFinite(player.keys) &&
          Math.floor(player.keys) === player.keys && player.keys >= 0;
      });
    }
    function validLedger(ledger, rewards) {
      if (!record(ledger)) return false;
      return Object.keys(ledger).every(function(id) {
        var entries = ledger[id];
        if (!identityApi || !identityApi.validPlayerId(id) || !record(entries)) return false;
        return Object.keys(entries).every(function(reference) {
          var entry = entries[reference];
          if (!reference || !record(entry) || typeof entry.source !== "string" || !entry.source.trim() ||
              typeof entry.amount !== "number" || !isFinite(entry.amount) ||
              Math.floor(entry.amount) !== entry.amount || entry.amount < 0) return false;
          if (rewards && entry.amount < 1) return false;
          // Keep recovery payload validation in the transaction helper, but
          // reject a non-record payload here so it cannot disappear as an empty ledger.
          return rewards || entry.recovery === undefined || record(entry.recovery);
        });
      });
    }
    function readStore() {
      if (!storage) throw storeError("storage-unavailable");
      var raw;
      // Unreadable wallet data may contain the only record of a paid rescue;
      // treating it as empty could conceal that recovery and overwrite evidence.
      try { raw = storage.getItem(KEY); }
      catch (error) { throw storeError("wallet-read-failed", error); }
      if (raw === null) return emptyStore();
      var value;
      try { value = JSON.parse(raw); }
      catch (error) { throw storeError("wallet-malformed-json", error); }
      if (!record(value)) throw storeError("wallet-invalid-shape");
      if (value.version === VERSION) {
        if (!validPlayers(value.players) ||
            (value.appliedRewards !== undefined && !validLedger(value.appliedRewards, true)) ||
            (value.appliedSpends !== undefined && !validLedger(value.appliedSpends, false)))
          throw storeError("wallet-invalid-shape");
        value.appliedRewards = value.appliedRewards || {};
        value.appliedSpends = value.appliedSpends || {};
        return value;
      }
      throw storeError("wallet-unsupported-version");
    }
    function writeStore(value) {
      if (!storage) throw storeError("storage-unavailable");
      var serialized = JSON.stringify(value), writeError = null;
      try { storage.setItem(KEY, serialized); } catch (error) { writeError = error; }
      var saved;
      try { saved = storage.getItem(KEY); }
      catch (error) { throw storeError("wallet-write-readback-failed", error); }
      if (saved !== serialized) throw storeError("wallet-write-failed", writeError);
      return value;
    }
    function reconcile(name) {
      var identity = resolveIdentity(name, storage), id = identity.playerId;
      var value = readStore();
      if (value.players[id]) return number(value.players[id].keys);
      // A display-name match is not evidence that a legacy balance belongs to
      // this local identity. Keep legacy stores untouched; initialize at zero.
      value.players[id] = {playerId: id, displayName: identity.displayName, keys: 0};
      writeStore(value);
      return 0;
    }
    function set(name, keyCount) {
      // The old setter let any app caller assign an arbitrary canonical
      // balance. Initialization now uses only validated evidence (or zero);
      // later balance changes must use an authorized domain operation.
      return reconcile(name);
    }
    function setDisplayName(name) {
      var identity = resolveIdentity(name, storage), value = readStore(), player = value.players[identity.playerId];
      if (!player) {
        player = {playerId: identity.playerId, displayName: identity.displayName, keys: 0};
        value.players[identity.playerId] = player;
      } else player.displayName = identity.displayName;
      writeStore(value);
      return player.displayName;
    }
    function serverEntry(name) {
      var id = resolveIdentity(name, storage).playerId;
      return serverBalanceCache[id] || {balance: 0, purchased: 0, allocations: [], fresh: false};
    }
    function serverBalance(name) {
      var entry = serverEntry(name);
      return (Number(entry.balance) > 0 || entry.fresh) ? Number(entry.balance) : 0;
    }
    function purchasedBalance(name) {
      var entry = serverEntry(name);
      return (Number(entry.purchased) > 0 || entry.fresh) ? Number(entry.purchased) : 0;
    }
    function available(name) {
      return reconcile(name) + serverBalance(name);
    }
    function markServerBalanceStale(name) {
      var id = resolveIdentity(name, storage).playerId, entry = serverBalanceCache[id];
      if (entry) entry.fresh = false;
    }
    function refreshServerBalance(name, client) {
      var id;
      try { id = resolveIdentity(name, storage).playerId; }
      catch (error) { return Promise.resolve({ok: false, reason: error.code || "wallet-identity-unavailable"}); }
      if (!client || typeof client.allocations !== "function")
        return Promise.resolve({ok: false, reason: "entitlement-client-unavailable"});
      var requestId = (serverBalanceRequests[id] || 0) + 1;
      serverBalanceRequests[id] = requestId;
      return Promise.resolve().then(function() {
        return typeof client.ensureSession === "function" ? client.ensureSession() : {ok: true};
      }).then(function(session) {
        if (!session || session.ok !== true) return {ok: false, reason: session && session.reason || "session-unavailable"};
        return client.allocations();
      }).then(function(result) {
        if (!result || result.ok !== true || typeof result.playerId !== "string" ||
            !Array.isArray(result.allocations)) {
          return {ok: false, reason: result && result.reason || "allocations-unavailable"};
        }
        var ids = Object.create(null), total = 0, purchased = 0;
        for (var i = 0; i < result.allocations.length; i += 1) {
          var allocation = result.allocations[i];
          var quantity = Number(allocation && allocation.quantity);
          var remaining = Number(allocation && allocation.remaining);
          if (!record(allocation) || typeof allocation.allocation_id !== "string" ||
              !allocation.allocation_id || ids[allocation.allocation_id] ||
              allocation.player_id !== result.playerId ||
              !Number.isInteger(quantity) || quantity < 0 ||
              !Number.isInteger(remaining) || remaining < 0 || remaining > quantity ||
              typeof allocation.source !== "string") {
            return {ok: false, reason: "allocations-invalid"};
          }
          ids[allocation.allocation_id] = true;
          total += remaining;
          if (allocation.source.indexOf("purchase:") === 0 ||
              allocation.source.indexOf("purchase-recovery:") === 0) purchased += remaining;
        }
        if (serverBalanceRequests[id] !== requestId) return {ok: false, reason: "stale-response"};
        var cacheEntry = {
          playerId: result.playerId, balance: total, purchased: purchased,
          allocations: clone(result.allocations), fresh: true
        };
        serverBalanceCache[id] = cacheEntry;
        serverBalanceCache[result.playerId] = cacheEntry;
        return {ok: true, playerId: result.playerId, earned: reconcile(name),
          server: total, purchased: purchased, available: reconcile(name) + total};
      }).catch(function() {
        return {ok: false, reason: "allocations-unavailable"};
      });
    }
    function spend(name, amount, reference, source, recovery, action, sourceMatch, identity) {
      // The wallet boundary independently checks the current live Journey
      // object and exact one-key delta; a Game Core result for another match
      // or a stale caller balance is not an authorized debit.
      var canonical;
      try { canonical = resolveIdentity(name, storage); }
      catch (error) { return {ok: false, applied: false, reason: error.code || error.message || "wallet-identity-unavailable"}; }
      var id = canonical.playerId, requestedName = profileId(name);
      // amount is the requested remaining balance (target), not the number of
      // keys to subtract. Validate the raw input before number() clamping so
      // negative, NaN, Infinity, and non-numeric values are rejected outright
      // instead of silently being coerced to a valid zero-balance target.
      var rawAmount = Number(amount);
      reference = String(reference || "").trim();
      source = String(source || "").trim();
      var gameCore = root && root.FinkGameCore;
      var battleApi = root && root.FinkJourneyBattleStore;
      var live = battleApi && battleApi.runtime && battleApi.runtime.get();
      var liveSession = live && live.session;
      var journeyMatch = liveSession && liveSession.active;
      var classicView = root && root.FinkRefactorClassicView;
      var classicMatch = classicView && classicView.getActiveMatch && classicView.getActiveMatch();
      var side = action && action.event && action.event.side;
      var participant = sourceMatch && sourceMatch.config && sourceMatch.config.players && sourceMatch.config.players[side];
      var activeMatch = source === "battle-rescue" ? journeyMatch : source === "classic-rescue" ? classicMatch : null;
      var matchIsCurrent = activeMatch === (action && action.state) &&
        (source === "battle-rescue" ? !!(live && live.playerName && identity &&
          profileId(live.playerName) === requestedName && live.progress === identity.progress &&
          liveSession.activeMatchId === identity.matchId) :
          !!(classicView && identity && identity.mode === "classic" &&
            classicView.getActiveMatchId && classicView.getActiveMatchId() === identity.matchId));
      var exactAction = action && action.state && (side === "red" || side === "yellow") &&
        (source === "battle-rescue" || source === "classic-rescue") && matchIsCurrent && sourceMatch && sourceMatch.status === "playing" &&
        participant && participant.kind === "human" && profileId(participant.name) === requestedName &&
        Number(sourceMatch.rescueKeys[side]) - Number(action.state.rescueKeys && action.state.rescueKeys[side]) === 1 &&
        Number(action.state.rescueKeysSpent && action.state.rescueKeysSpent[side]) === Number(sourceMatch.rescueKeysSpent && sourceMatch.rescueKeysSpent[side] || 0) + 1 &&
        Array.isArray(action.state.moves) && action.state.moves.length === sourceMatch.moves.length + 1 &&
        action.state.moves[action.state.moves.length - 1].side === side &&
        action.state.moves[action.state.moves.length - 1].rescued === true &&
        gameCore && gameCore.isValidatedRescueResult && gameCore.isValidatedRescueResult(action, sourceMatch);
      if (!id || !isFinite(rawAmount) || rawAmount < 0 || !reference || !storage || !exactAction)
        return {ok: false, applied: false, reason: "invalid-spend"};
      amount = number(rawAmount);
      if (recovery && (source !== "battle-rescue" && source !== "classic-rescue" ||
          recovery.version !== 1 ||
          recovery.playerId !== id || recovery.reference !== reference ||
          recovery.source !== source || !recovery.progress || !recovery.battleIdentity ||
          !recovery.match || !Array.isArray(recovery.match.moves) || !recovery.match.moves.length ||
          recovery.match.moves[recovery.match.moves.length - 1].rescued !== true))
        return {ok: false, applied: false, reason: "invalid-recovery"};
      if (recovery) {
        var recoverySide = recovery.side || "red";
        var rescueKeys = recovery.match.rescueKeys && recovery.match.rescueKeys;
        if (!rescueKeys || !isFinite(Number(rescueKeys[recoverySide])) || Number(rescueKeys[recoverySide]) !== amount ||
            recovery.match.moves[recovery.match.moves.length - 1].side !== recoverySide) {
          return {ok: false, applied: false, reason: "invalid-recovery"};
        }
      }
      if (recovery) recovery = clone(recovery);

      var value;
      try { value = readStore(); }
      catch (error) { return {ok: false, applied: false, reason: error.code || "wallet-read-failed"}; }
      var current;
      current = value.players[id] ? number(value.players[id].keys) : 0;
      if (!value.players[id]) value.players[id] = {playerId: id, displayName: canonical.displayName, keys: current};
      value.appliedSpends = value.appliedSpends && typeof value.appliedSpends === "object" ? value.appliedSpends : {};
      value.appliedSpends[id] = value.appliedSpends[id] && typeof value.appliedSpends[id] === "object" ? value.appliedSpends[id] : {};
      var previous = value.appliedSpends[id][reference];
      if (previous) {
        if (String(previous.source || "") !== source ||
            number(previous.amount) !== amount) {
          return {ok: false, applied: false, reason: "reference-conflict"};
        }
        if (recovery && previous.recovery &&
            (previous.recovery.battleIdentity !== recovery.battleIdentity ||
             previous.recovery.progress !== recovery.progress ||
             previous.recovery.playerName !== recovery.playerName)) {
          return {ok: false, applied: false, reason: "reference-conflict"};
        }
        if (recovery && !previous.recovery) {
          previous.recovery = recovery;
          var recoveredSerialized = JSON.stringify(value);
          try { storage.setItem(KEY, recoveredSerialized); } catch (error) {}
          var recoveredSaved = null;
          try { recoveredSaved = storage.getItem(KEY); } catch (error) {}
          if (recoveredSaved !== recoveredSerialized)
            return {ok: false, applied: false, reason: "persistence-failed", ambiguous: true};
        }
        return {
          ok: true, applied: false, alreadyApplied: true,
          balance: value.players[id] ? number(value.players[id].keys) : 0
        };
      }
      // Consume only after the canonical balance agrees with the source match;
      // this prevents stale snapshots from turning a debit into a no-op.
      var fundingSource = identity && identity.fundingSource === "server" ? "server" : "local";
      var balanceBefore = fundingSource === "server" ? Number(identity.availableBefore) : available(name);
      if (!Number.isInteger(balanceBefore) || Number(sourceMatch.rescueKeys[side]) !== balanceBefore ||
          rawAmount !== balanceBefore - 1)
        return {ok: false, applied: false, reason: "authorized-balance-mismatch", available: balanceBefore};
      if (fundingSource === "server" && (!serverEntry(name).fresh || serverBalance(name) < 1))
        return {ok: false, applied: false, reason: "server-balance-unavailable", available: serverBalance(name)};
      if (!gameCore.consumeValidatedRescueResult(action, sourceMatch))
        return {ok: false, applied: false, reason: "rescue-authorization-used"};

      if (fundingSource === "local" && (amount > balanceBefore || current < 1)) {
        return {ok: false, applied: false, reason: "insufficient-balance",
          available: balanceBefore, requested: amount};
      }
      var next = amount;
      if (fundingSource === "local")
        value.players[id] = {playerId: id, displayName: canonical.displayName, keys: current - 1};
      value.appliedSpends[id][reference] = {
        source: source, amount: amount, spentAt: new Date().toISOString(),
        recovery: recovery || undefined,
        fundingSource: fundingSource,
        serverStatus: fundingSource === "server" ? "pending" : undefined
      };

      var serialized = JSON.stringify(value);
      try {
        storage.setItem(KEY, serialized);
      } catch (error) {}

      var saved = null;
      try {
        saved = storage.getItem(KEY);
      } catch (error) {}
      if (saved !== serialized) {
        return {ok: false, applied: false, reason: "persistence-failed", ambiguous: true};
      }

      if (fundingSource === "local")
        dispatchWalletChange(name, "spend-local", available(name));
      else
        dispatchWalletChange(name, "spend-server-pending", available(name));

      return {ok: true, applied: true, balance: next, serverPending: fundingSource === "server"};
    }
    function confirmServerSpend(name, reference) {
      try {
        var id = resolveIdentity(name, storage).playerId;
        var value = readStore(), entry = value.appliedSpends && value.appliedSpends[id] &&
          value.appliedSpends[id][String(reference || "").trim()];
        if (!entry || entry.fundingSource !== "server")
          return {ok: false, reason: "server-spend-record-missing"};
        if (entry.serverStatus === "confirmed") return {ok: true, alreadyConfirmed: true};
        if (entry.serverStatus !== "pending") return {ok: false, reason: "server-spend-state-invalid"};
        entry.serverStatus = "confirmed";
        // The server confirmed a 1-key debit. Update the cache to reflect
        // the known post-spend server balance until the next refresh.
        var cacheEntry = serverBalanceCache[id];
        if (cacheEntry) {
          cacheEntry.balance = Math.max(0, Number(cacheEntry.balance) - 1);
          cacheEntry.fresh = true;
        }
        var serialized = JSON.stringify(value);
        storage.setItem(KEY, serialized);
        if (storage.getItem(KEY) !== serialized) return {ok: false, reason: "server-spend-confirmation-ambiguous", ambiguous: true};
        dispatchWalletChange(name, "spend-server-confirmed", available(name));
        return {ok: true};
      } catch (error) {
        return {ok: false, reason: error.code || "server-spend-confirmation-failed", ambiguous: true};
      }
    }
    function cancelServerSpend(name, reference) {
      try {
        var id = resolveIdentity(name, storage).playerId;
        var value = readStore(), ledger = value.appliedSpends && value.appliedSpends[id];
        var entry = ledger && ledger[String(reference || "").trim()];
        if (!entry || entry.fundingSource !== "server" || entry.serverStatus !== "pending")
          return {ok: false, reason: "server-spend-state-invalid"};
        delete ledger[String(reference || "").trim()];
        var serialized = JSON.stringify(value);
        storage.setItem(KEY, serialized);
        if (storage.getItem(KEY) !== serialized)
          return {ok: false, reason: "server-spend-cancel-ambiguous", ambiguous: true};
        return {ok: true};
      } catch (error) {
        return {ok: false, reason: error.code || "server-spend-cancel-failed", ambiguous: true};
      }
    }
    function pendingRescueRecoveries(name) {
      if (!storage) return {ok: false, reason: "storage-unavailable", recoveries: []};
      try {
        var id = resolveIdentity(name, storage).playerId;
        var value = readStore(), ledger = value.appliedSpends && value.appliedSpends[id] || {};
        return {ok: true, recoveries: Object.keys(ledger).filter(function(reference) {
          return ledger[reference] && ledger[reference].recovery;
        }).map(function(reference) {
          return {reference: reference, amount: number(ledger[reference].amount),
            source: ledger[reference].source, fundingSource: ledger[reference].fundingSource || "local",
            serverStatus: ledger[reference].serverStatus || null,
            recovery: clone(ledger[reference].recovery)};
        })};
      } catch (error) { return {ok: false, reason: error.code || "recovery-read-failed", recoveries: []}; }
    }
    function pendingRescueRecovery(name, reference) {
      var result = pendingRescueRecoveries(name);
      if (!result.ok) return result;
      return {ok: true, recovery: result.recoveries.filter(function(item) {
        return item.reference === reference;
      })[0] || null};
    }
    function clearRescueRecovery(name, reference) {
      if (!storage) return {ok: false, reason: "storage-unavailable"};
      try {
        var id = resolveIdentity(name, storage).playerId;
        var value = readStore(), entry = value.appliedSpends && value.appliedSpends[id] && value.appliedSpends[id][reference];
        if (!entry || !entry.recovery) return {ok: true, alreadyCleared: true};
        delete entry.recovery;
        var serialized = JSON.stringify(value);
        storage.setItem(KEY, serialized);
        if (storage.getItem(KEY) !== serialized) return {ok: false, reason: "recovery-clear-failed"};
        return {ok: true};
      } catch (error) { return {ok: false, reason: error.code || "recovery-clear-failed", error: error}; }
    }
    function applyReward(name, amount, reference, source, authorization) {
      var canonical;
      try { canonical = resolveIdentity(name, storage); }
      catch (error) { return {ok: false, applied: false, reason: error.code || error.message || "wallet-identity-unavailable"}; }
      var id = canonical.playerId, requestedName = profileId(name);
      if (!storage) return {ok: false, applied: false, reason: "invalid-reward"};
      amount = Number(amount);
      reference = String(reference || "").trim();
      source = String(source || "").trim();
      if (!isFinite(amount) || Math.floor(amount) !== amount || amount < 1 || !reference || !source)
        return {ok: false, applied: false, reason: "invalid-reward"};
      var value;
      try { value = readStore(); }
      catch (error) { return {ok: false, applied: false, reason: error.code || "wallet-read-failed"}; }
      // Each reward source must carry independently checkable evidence; a
      // caller-controlled source/reference pair is never sufficient to mint keys.
      var core = root && root.FinkGameCore, battleApi = root && root.FinkJourneyBattleStore;
      var live = battleApi && battleApi.runtime && battleApi.runtime.get();
      var currentMatch = live && live.session && live.session.active;
      var completedVictory = Number(authorization && authorization.victory);
      var completedRealm = Number(authorization && authorization.realm);
      var liveProgress = String(live && live.progress || "").split(":");
      var redPlayer = currentMatch && currentMatch.config && currentMatch.config.players &&
        currentMatch.config.players.red;
      var validJourneyVictory = !!(authorization && authorization.match &&
        authorization.match === currentMatch && core && core.isValidatedCompletedMatch &&
        core.isValidatedCompletedMatch(authorization.match) &&
        currentMatch.status === "complete" && currentMatch.winner === "red" &&
        currentMatch.config && currentMatch.config.mode === "continuous" &&
        redPlayer && redPlayer.kind === "human" &&
        profileId(redPlayer.name) === requestedName &&
        live && live.playerName && profileId(live.playerName) === requestedName &&
        liveProgress.length === 4 && isFinite(completedVictory) &&
        Math.floor(completedVictory) === completedVictory && completedVictory > 0 &&
        Number(liveProgress[3]) === completedVictory - 1);
      var authorized = false;
      if (source === "journey-clean-win") {
        authorized = validJourneyVictory && amount === 1 &&
          Number(currentMatch.rescueKeysSpent && currentMatch.rescueKeysSpent.red) === 0 &&
          reference === "journey-win:" + id + ":" + String(completedVictory);
      } else if (source === "journey-realm-completion") {
        authorized = validJourneyVictory && amount === 15 &&
          Number.isInteger(completedRealm) && completedRealm > 0 &&
          Number(liveProgress[0]) === completedRealm &&
          Number(liveProgress[1]) === 14 && Number(liveProgress[2]) === 0 &&
          reference === "journey-realm:" + id + ":" + String(completedRealm);
      } else if (source === "journey-welcome") {
        // Only createHero() writes this durable eligibility marker, after
        // confirming the hero is genuinely new. The stable-ID reward reference
        // makes retries safe if wallet and roster writes are interrupted.
        try {
          var roster = JSON.parse(storage.getItem("fink.refactor.hero-roster.v1") || "null");
          authorized = amount === 5 && reference === "journey-welcome:" + id &&
            roster && roster.version === 1 && record(roster.heroes) &&
            Object.keys(roster.heroes).some(function(heroId) {
              var hero = roster.heroes[heroId];
              return record(hero) && hero.welcomeRewardPending === true &&
                hero.welcomeRewardPlayerId === id;
            });
        } catch (error) { return {ok: false, applied: false, reason: "reward-authorization-read-failed"}; }
      } else if (source === "daily-checkin") {
        var today = new Date(), day = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
        try {
          var checkins = JSON.parse(storage.getItem("fink.refactor.daily-checkin.v2") || "null");
          var claims = checkins && checkins.players && checkins.players[id] && checkins.players[id].checkins;
          var legacyDailyReference = "daily:" + requestedName + ":" + day;
          var canonicalDailyReference = "daily:" + id + ":" + day;
          authorized = amount === 1 && (reference === canonicalDailyReference || reference === legacyDailyReference) &&
            Array.isArray(claims) && claims.indexOf(day) >= 0;
        } catch (error) { return {ok: false, applied: false, reason: "reward-authorization-read-failed"}; }
      } else if (source === "classic-win") {
        // Classic win reward: one key per qualifying victory threshold reached.
        // Evidence: a completed Classic match with a human winner, linkTarget >= 5,
        // validated by game-core. Reference: classic-win:<playerId>:<difficulty>:<qualifyingWinCount>.
        var classicMatch = authorization && authorization.match;
        var classicVictory = Number(authorization && authorization.victory);
        var classicDifficulty = String(authorization && authorization.progress || "");
        authorized = !!(
          classicMatch &&
          core && core.isValidatedCompletedMatch &&
          core.isValidatedCompletedMatch(classicMatch) &&
          classicMatch.status === "complete" &&
          (classicMatch.winner === "red" || classicMatch.winner === "yellow") &&
          classicMatch.config && classicMatch.config.players &&
          classicMatch.config.players[classicMatch.winner] &&
          classicMatch.config.players[classicMatch.winner].kind === "human" &&
          profileId(classicMatch.config.players[classicMatch.winner].name) === requestedName &&
          Number.isInteger(classicVictory) && classicVictory > 0 &&
          classicMatch.config && Number(classicMatch.config.linkTarget) >= 5 &&
          reference === "classic-win:" + id + ":" + classicDifficulty + ":" + String(classicVictory)
        );
      } else if (source === "rewarded-ad" || source.indexOf("purchase:") === 0) {
        // Monetization records these claims only after its provider verification
        // succeeds. Requiring the durable claim blocks a direct wallet credit.
        try {
          var monetization = JSON.parse(storage && storage.getItem("finkMonetizationState") || "null");
          if (source === "rewarded-ad") {
            var adReference = reference.indexOf("rewarded-ad:") === 0 ? reference.slice("rewarded-ad:".length) : "";
            authorized = !!(adReference && monetization && monetization.rewardedClaims && monetization.rewardedClaims[adReference]);
          } else {
            var purchaseReference = reference.indexOf("purchase:") === 0 ? reference.slice("purchase:".length) : "";
            var productId = source.slice("purchase:".length);
            authorized = !!(purchaseReference && monetization && monetization.verifiedPurchases &&
              monetization.verifiedPurchases[purchaseReference] === productId);
          }
        } catch (error) { return {ok: false, applied: false, reason: "reward-authorization-read-failed"}; }
      }
      if (!authorized)
        return {ok: false, applied: false, reason: "unauthorized-reward"};
      value.appliedRewards = value.appliedRewards && typeof value.appliedRewards === "object" ? value.appliedRewards : {};
      value.appliedRewards[id] = value.appliedRewards[id] && typeof value.appliedRewards[id] === "object" ? value.appliedRewards[id] : {};
      var previous = value.appliedRewards[id][reference];
      if (previous) {
        if (String(previous.source || "") !== source ||
            number(previous.amount) !== amount) {
          return {ok: false, applied: false, reason: "reference-conflict"};
        }
        return {
          ok: true, applied: false, alreadyApplied: true,
          balance: value.players[id] ? number(value.players[id].keys) : 0
        };
      }

      var current = value.players[id] ? number(value.players[id].keys) : 0;
      var next = current + amount;
      value.players[id] = {playerId: id, displayName: canonical.displayName, keys: next};
      value.appliedRewards[id][reference] = {
        source: source, amount: amount, appliedAt: new Date().toISOString()
      };

      var serialized = JSON.stringify(value);
      try {
        storage.setItem(KEY, serialized);
      } catch (error) {}

      var saved = null;
      try {
        saved = storage.getItem(KEY);
      } catch (error) {}

      if (saved !== serialized) {
        return {ok: false, applied: false, reason: "persistence-failed"};
      }

      dispatchWalletChange(name, "reward", available(name));
      return {ok: true, applied: true, balance: next};
    }
    return {reconcile: reconcile, set: set, setDisplayName: setDisplayName, spend: spend, applyReward: applyReward,
      available: available, serverBalance: serverBalance, purchasedBalance: purchasedBalance,
      refreshServerBalance: refreshServerBalance, markServerBalanceStale: markServerBalanceStale,
      confirmServerSpend: confirmServerSpend, cancelServerSpend: cancelServerSpend,
      pendingRescueRecoveries: pendingRescueRecoveries,
      pendingRescueRecovery: pendingRescueRecovery,
      clearRescueRecovery: clearRescueRecovery,
      playerIdentity: function(name) { return resolveIdentity(name, storage); }};
  }
  return {KEY: KEY, VERSION: VERSION, create: create, profileId: profileId,
    validPlayerId: identityApi && identityApi.validPlayerId};
});
