/* Player-versus-Player modes inside the persistent refactored shell. */
(function() {
  "use strict";
  var BOARD_MODE_KEY = "fink.journey.board-mode";
  function getBoardMode() {
    try {
      return localStorage.getItem(BOARD_MODE_KEY) === "3d" ? "3d" : "2d";
    } catch (error) {
      return "2d";
    }
  }
  var core = window.FinkGameCore;
  var sessions = window.FinkMatchSession;
  var computer = window.FinkComputerEngine;
  var matchStores = window.FinkMatchStore;
  var profileStores = window.FinkProfileStore;
  var heroStores = window.FinkHeroStore;
  var keyBalanceApi = window.FinkKeyBalanceStore;
  var classicRescueTransactionApi = window.FinkClassicRescueTransaction;
  var app = window.FinkRefactorShell;
  var chaosApi = window.FinkBoardChaos;
  var avatars = window.FinkAvatarPresenter;
  if (!core || !sessions || !computer || !matchStores || !profileStores || !heroStores || !keyBalanceApi || !app || !chaosApi || !classicRescueTransactionApi) return;
  var config = {mode: "single", linkTarget: 4, difficulty: "easy", pace: "normal", players: {red: "player1", yellow: "player2"}};
  var profileStore = profileStores.create();
  var keyBalances = keyBalanceApi.create();
  var heroStore = heroStores.create();
  var profiles = profileStore.load();
  var matchStore = matchStores.create();
  var session = sessions.createSession(config);
  session.savedMatches = matchStore.load().savedMatches;
  // Per-side anonymous-session recognition. Only sides the application
  // explicitly designates are anonymous; this is never inferred from
  // "Player 1"/"Player 2" or any placeholder name. match.config.players
  // names and IDs are unchanged by this flag.
  session.anonymousSides = {red: false, yellow: false};
  var board = document.getElementById("refactor-classic-board");
  var boardChaos = chaosApi.create(board);
  var heading = document.getElementById("refactor-classic-heading");
  var red = document.getElementById("refactor-classic-red-player");
  var yellow = document.getElementById("refactor-classic-yellow-player");
  var turn = document.getElementById("refactor-classic-turn");
  var status = document.getElementById("refactor-classic-status");
  var start = document.getElementById("refactor-classic-start");
  var pause = document.getElementById("refactor-classic-pause");
  var restart = document.getElementById("refactor-classic-restart");
  var choice = document.getElementById("refactor-classic-choice");
  var profileDialog = document.getElementById("refactor-classic-profile-dialog");
  var profileForm = document.getElementById("refactor-classic-profile-form");
  var profileName = document.getElementById("refactor-classic-profile-name");
  var profileCopy = document.getElementById("refactor-classic-profile-copy");
  var linksPill = document.getElementById("refactor-classic-links-pill");
  var roundPill = document.getElementById("refactor-classic-round-pill");
  var modePill = document.getElementById("refactor-classic-mode-pill");
  var progressNode = document.getElementById("refactor-classic-progress");
  var classicProgressData = {counts: {}, thresholds: {easy: 10, normal: 7, hard: 5, "very hard": 3, impossible: 1}};
  var classicProgressError = "";
  var classicProgressNotice = "";
  var classicProgressPending = false;
  var classicProgressRequest = 0;
  var classicProgressDifficultyOverride = "";
  var timer = null;
  var resultTimer = null;
  var resultPending = false;
  var simulationPaused = false;
  var walletFailure = "";
  var computerTurnFailure = "";
  // Bounded recovery counter for a computer turn that a stale callback dropped.
  var computerTurnRearms = 0;
  var pendingRescue = null;
  var rescuePersistenceBlocked = false;
  // During boot or Saved Games recovery, do not show or advance the transient
  // pre-recovery board. The gate opens only after the recovery outcome is known.
  var recoveryPending = true;
  function walletErrorText(error) { return "Rescue Key wallet unavailable (" + String(error && (error.code || error.message) || "read failed") + "). The balance cannot be confirmed."; }
  function classicProgressDifficulty(value) {
    value = String(value || config.difficulty || "easy").trim().toLowerCase();
    return value === "medium" ? "normal" : value;
  }
  function loadClassicProgress() {
    try {
      var raw = localStorage.getItem("fink.refactor.classic-progress.v1");
      if (raw) {
        var value = JSON.parse(raw);
        if (value && typeof value === "object" && value.counts && value.thresholds) {
          classicProgressData.counts = value.counts;
          classicProgressData.thresholds = value.thresholds;
        }
      }
    } catch (error) {}
  }
  function saveClassicProgress() {
    try {
      localStorage.setItem("fink.refactor.classic-progress.v1", JSON.stringify(classicProgressData));
    } catch (error) {}
  }
  function renderClassicProgress(difficulty) {
    if (!progressNode) return;
    var selected = classicProgressDifficulty(difficulty);
    if (classicProgressPending) {
      progressNode.textContent = "Checking saved Rescue Key progress...";
      return;
    }
    if (!classicProgressData || !classicProgressData.counts || !classicProgressData.thresholds) {
      classicProgressData = {counts: {}, thresholds: {easy: 10, normal: 7, hard: 5, "very hard": 3, impossible: 1}};
    }
    var count = Number(classicProgressData.counts[selected] || 0);
    var threshold = Number(classicProgressData.thresholds[selected] || 0);
    if (!Number.isInteger(count) || count < 0 || !Number.isInteger(threshold) || threshold < 1) {
      progressNode.textContent = "Saved Rescue Key progress is unavailable for this difficulty.";
      return;
    }
    var keysAwarded = Math.floor(count / threshold);
    var remaining = keysAwarded > 0 ? (threshold - (count % threshold)) || threshold : threshold - count;
    if (remaining <= 0) remaining = threshold;
    progressNode.textContent = "Rescue Keys · " + count + " / " + threshold + " wins · " + remaining + " more wins to next key" +
      (classicProgressNotice ? " — " + classicProgressNotice : "");
  }
  function refreshClassicProgress(difficulty) {
    var requestId = ++classicProgressRequest;
    classicProgressPending = true;
    classicProgressError = "";
    renderClassicProgress(difficulty);
    var cfg = window.FINK_MONETIZATION;
    if (!cfg || !cfg.workerUrl || !window.FinkEntitlementSession || !window.FinkEntitlementClient) {
      // Classic is local-first: a missing backend never blocks gameplay and
      // never presents a reconnect warning. Leave the error clear so the
      // neutral "has not been loaded" message renders instead.
      classicProgressPending = false;
      renderClassicProgress(difficulty);
      return;
    }
    var sessionClient = window.FinkEntitlementSession.create({baseUrl: cfg.workerUrl});
    var entitlementClient = window.FinkEntitlementClient.create({baseUrl: cfg.workerUrl, session: sessionClient});
    entitlementClient.classicProgress().then(function (result) {
      if (requestId !== classicProgressRequest) return;
      classicProgressPending = false;
      if (result && result.ok === true && result.counts && result.thresholds) {
        // Backend progress is advisory only. Local progress is authoritative
        // and is never overwritten by the server: locally tracked wins are
        // never lost, and a backend outage never clears progress.
        classicProgressError = "";
      } else {
        classicProgressError = "";
      }
      renderClassicProgress(difficulty);
    }).catch(function () {
      if (requestId !== classicProgressRequest) return;
      classicProgressPending = false;
      renderClassicProgress(difficulty);
    });
  }
  function submitClassicRewardResult(match) {
    var winner = match && match.winner;
    var winnerPlayer = winner && match.config && match.config.players && match.config.players[winner];
    if (!winnerPlayer || winnerPlayer.kind !== "human" || match.config.mode === "simulated") return;
    var cfg = window.FINK_MONETIZATION;
    if (!cfg || !cfg.workerUrl || !window.FinkEntitlementSession) {
      // Classic is local-first: a missing backend never blocks gameplay and
      // never presents a reconnect warning. The local match result is already
      // settled; server submission is best-effort only.
      return;
    }
    var sessionClient = window.FinkEntitlementSession.create({baseUrl: cfg.workerUrl});
    sessionClient.ensure().then(function (sessionResult) {
      if (!sessionResult || !sessionResult.sessionToken) throw new Error("session-unavailable");
      var token = sessionResult.sessionToken;
      var difficulty = classicProgressDifficulty(match.config.difficulty);
      var headers = {"content-type":"application/json","authorization":"Bearer " + token};
      return fetch(cfg.workerUrl.replace(/\/$/,"") + "/classic/match/start", {
        method:"POST", headers:headers,
        body:JSON.stringify({difficulty:difficulty,linkTarget:match.config.linkTarget})
      }).then(function (response) { return response.json(); }).then(function (startResult) {
        if (!startResult || startResult.ok !== true || !startResult.matchId)
          throw new Error((startResult && startResult.reason) || "classic-match-start-failed");
        return fetch(cfg.workerUrl.replace(/\/$/,"") + "/classic/match/result", {
          method:"POST", headers:headers,
          body:JSON.stringify({matchId:startResult.matchId,match:match})
        }).then(function (response) { return response.json(); });
      });
    }).then(function (result) {
      if (!result || result.ok !== true) {
        classicProgressNotice = result && result.reason === "insufficient-links" ?
          "This win did not qualify; 5+ links are required." : "The latest win was not recorded.";
      } else {
        classicProgressNotice = "";
      }
      refreshClassicProgress(match.config.difficulty);
    }).catch(function () {
      classicProgressPending = false;
      classicProgressNotice = "The latest win was not recorded.";
      renderClassicProgress(match.config.difficulty);
    });
  }
  // Ensure the active match carries a durable matchUid for recovery identity.
  // Legacy saved matches without matchUid get one generated here so recovery
  // references remain stable across reloads without changing save-game format.
  function ensureMatchUid() {
    if (session && session.active && !session.active.matchUid) {
      session.active.matchUid = "match-legacy-" + Date.now().toString(36);
    }
  }
  // Recover any unresolved Classic rescue debit before the view becomes active.
  // Recovery evidence is never cleared on route change or new-match creation;
  // it is only cleared after a successful journal clear in savePaid.
  function persistRecoveredClassicMatch(match) {
    if (!match || !match.config || !match.matchUid) return {ok: false, reason: "recovery-match-invalid"};
    var key = sessions.configKey(match.config);
    var savedMatches = matchStore.load().savedMatches || {};
    savedMatches[key] = match;
    matchStore.save(savedMatches);
    var verified = matchStore.load().savedMatches[key];
    if (!verified || verified.matchUid !== match.matchUid ||
        !verified.lastMove || !match.lastMove ||
        verified.lastMove.row !== match.lastMove.row || verified.lastMove.column !== match.lastMove.column) {
      return {ok: false, reason: "recovery-match-persistence-failed"};
    }
    session.savedMatches = matchStore.load().savedMatches;
    return {ok: true, key: key};
  }
  async function recoverPendingRescue() {
    if (!session || !session.active || !classicRescueTransactionApi) return {ok: true, pending: false};
    ensureMatchUid();
    var playerName = session.active.config && session.active.config.players &&
      session.active.config.players[session.active.turn] &&
      session.active.config.players[session.active.turn].name;
    if (!playerName) return {ok: true, pending: false};
    recoveryPending = true;
    var progress = "classic:" + (session.active.config && session.active.config.mode || "classic") + ":" + (session.active.continuousRound || 1);
    var result;
    try {
      result = await classicRescueTransactionApi.recover({
        keyBalanceStore: keyBalances,
        matchStore: matchStore,
        savedMatches: session.savedMatches,
        persistRecoveredMatch: persistRecoveredClassicMatch,
        playerName: playerName,
        progress: progress,
        matchUid: session.active.matchUid
      });
    } catch (error) {
      rescuePersistenceBlocked = true;
      walletFailure = "Rescue Key spend outcome uncertain — your move is retained and will be recovered on reload.";
      result = {ok: false, paid: true, blocked: true, reason: "recovery-threw", error: error};
    }
    if (result.ok && result.pending) {
      // Recovery completed: adopt the persisted match and clear the blocked flag.
      session.active = result.match;
      rescuePersistenceBlocked = false;
      pendingRescue = null;
    } else if (!result.ok && result.paid && result.blocked) {
      // Unresolved debit: retain evidence, block moves, report outcome uncertain.
      rescuePersistenceBlocked = true;
      walletFailure = "Rescue Key spend outcome uncertain — your move is retained and will be recovered on reload.";
    } else if (!result.ok) {
      walletFailure = "Rescue Key recovery was rejected (" + String(result.reason || "unknown") + ").";
    }
    recoveryPending = false;
    return result;
  }
  var simulationStorageKey = "fink.refactor.simulation.v1";
  function cellId(row, column) { return row + "-" + column; }
  function winnerLabel(match) {
    if (match.winner !== "red" && match.winner !== "yellow") return "";
    var player = match.config.players[match.winner];
    var name = player.kind === "computer" ? "Computer" : player.name;
    return name + " " + (match.winner === "red" ? "🔴" : "🟡") + " wins";
  }
  function blockersForRound(round) {
    var count = Math.min(25, Math.max(0, (round - 1) * 2));
    var cells = [], seed = (round * 1103515245 + 12345) >>> 0;
    while (cells.length < count) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      var cell = cellId(Math.floor(seed / 65536) % core.BOARD_SIZE, Math.floor(seed / 256) % core.BOARD_SIZE);
      if (cells.indexOf(cell) < 0) cells.push(cell);
    }
    return cells;
  }
  function roundOptions(round) { return {blocked: config.mode === "continuous" || config.mode === "simulated" ? blockersForRound(round) : []}; }
  function simulationTarget(round) { var cycleRound = ((round - 1) % 22) + 1; return cycleRound < 5 ? 4 : cycleRound < 10 ? 5 : cycleRound < 16 ? 6 : 7; }
  function simulationDifficulty() { return ["easy", "medium", "hard", "very hard", "impossible"][Math.floor(Math.random() * 5)]; }
  function persistSimulation() {
    if (!session || !session.active || session.active.config.mode !== "simulated" || session.active.status === "setup") return;
    try { localStorage.setItem(simulationStorageKey, JSON.stringify({version: 1, active: session.active, paused: simulationPaused})); } catch (error) {}
  }
  function clearSimulation() { try { localStorage.removeItem(simulationStorageKey); } catch (error) {} }
  function restoreSimulation() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(simulationStorageKey) || "null"); } catch (error) { saved = null; }
    if (!saved || saved.version !== 1 || !saved.active || !saved.active.config || saved.active.config.mode !== "simulated") return;
    var restored = saved.active;
    if (!restored.board || !restored.blocked || !restored.rescueKeys || !restored.config.players) return;
    config = restored.config;
    session = sessions.createSession(config, {blocked: Object.keys(restored.blocked).filter(function(cell) { return restored.blocked[cell]; }), rescueKeys: restored.rescueKeys, startingSide: restored.startingSide});
    session.active = restored;
    session.phase = restored.status === "playing" ? "playing" : "setup";
    simulationPaused = !!saved.paused;
  }
  function setMode(mode, options) {
    options = options || {};
    // CR-072: local human-versus-human play is removed from the initial product
    // experience. "single" and "continuous" modes always configure two human
    // participants; reject them here so alternate entry points (direct
    // navigation, programmatic calls, etc.) cannot start a local PvP match.
    // Computer-only (simulated) and human-vs-computer (computer) modes remain
    // available.
    if (mode === "single" || mode === "continuous") return;
    cancelComputer();
    computerTurnFailure = "";
    computerTurnRearms = 0;
    // A new match must not inherit the pause state of a previous Simulation.
    // Without this, a Classic match started after a paused Simulation never
    // scheduled its computer turn and the board sat on the computer's turn.
    simulationPaused = false;
    if (mode === "simulated") config = {mode: "simulated", linkTarget: 4, difficulty: simulationDifficulty(), pace: "normal", players: {red: "computer1", yellow: "computer2"}};
    else if (mode === "computer") {
      var activeHero = heroStore.readActive();
      if (!activeHero || !activeHero.name) {
        walletFailure = "The active Journey player could not be resolved. Classic was not started.";
        return false;
      }
      try { keyBalances.playerIdentity(activeHero.name); }
      catch (error) { walletFailure = walletErrorText(error); return false; }
      var humanSide = options.humanSide === "yellow" ? "yellow" : "red";
      var humanName = activeHero.name;
      config = {mode: "single", linkTarget: Number(options.linkTarget) || 4, difficulty: options.difficulty || "easy", pace: options.pace || "normal", players: humanSide === "yellow" ? {red: "computer1", yellow: {id: "human-player", name: humanName, kind: "human"}} : {red: {id: "human-player", name: humanName, kind: "human"}, yellow: "computer2"}};
    } else config = {mode: mode === "continuous" ? "continuous" : "single", linkTarget: Number(options.linkTarget) || 4, difficulty: "easy", pace: "normal", players: {red: {id: "player1", name: options.redName || profiles.slots.red.name, kind: "human"}, yellow: {id: "player2", name: options.yellowName || profiles.slots.yellow.name, kind: "human"}}};
    var nextConfig = core.normalizeConfig(config);
    session = sessions.createSession(nextConfig, roundOptions(1));
    // Per-side anonymous-session recognition, authored here for every fresh
    // session. Only sides the application explicitly designates are anonymous;
    // this is never inferred from "Player 1"/"Player 2" or any placeholder
    // name. match.config.players names and IDs are unchanged by this flag.
    session.anonymousSides = {red: false, yellow: false};
    ["red", "yellow"].forEach(function(side) {
      var participant = session.active.config.players[side];
      if (participant.kind === "computer" && nextConfig.mode !== "simulated") {
        var savedComputer = profiles.people[participant.name];
        session.active.rescueKeys[side] = Number(savedComputer && savedComputer.keys || 0);
      }
    });
    session.savedMatches = matchStore.load().savedMatches;
    if (mode === "simulated") {
      // Legacy versions could park simulations in generic Saved Games. Ignore
      // those records so they can never intercept a fresh Simulation start.
      session.savedMatches = Object.keys(session.savedMatches || {}).reduce(function(kept, key) {
        var saved = session.savedMatches[key];
        if (!saved || !saved.config || saved.config.mode !== "simulated") kept[key] = saved;
        return kept;
      }, {});
    }
    session.active.continuousRound = 1;
    if (!applyProfiles()) { render(); return false; }
    if (mode === "simulated") persistSimulation();
    walletFailure = "";
    return true;
  }
  function applyProfiles() {
    var prepared = {};
    try { ["red", "yellow"].forEach(function(side) {
      if (session.active.config.players[side].kind === "computer") return;
      if (session.active.config.mode === "single" && isVersusComputer(session.active.config)) {
        var activeHero = heroStore.readActive();
        if (!activeHero || !activeHero.name) throw new Error("active-journey-player-unavailable");
        var currentIdentity = keyBalances.playerIdentity(activeHero.name);
        var activeBalance = keyBalances.available(activeHero.name);
        var cfg = window.FINK_MONETIZATION;
        if (cfg && cfg.workerUrl && window.FinkEntitlementSession && window.FinkEntitlementClient && activeHero.name) {
          try {
            var sessionClient = window.FinkEntitlementSession.create({baseUrl: cfg.workerUrl});
            var entitlementClient = window.FinkEntitlementClient.create({baseUrl: cfg.workerUrl, session: sessionClient});
            keyBalances.refreshServerBalance(activeHero.name, entitlementClient).then(function() {
              if (session && session.active && session.active.rescueKeys) {
                session.active.rescueKeys[side] = keyBalances.available(activeHero.name);
              }
              render();
            }).catch(function() {});
          } catch (e) {}
        }
        prepared[side] = {canonical: true, person: {name: activeHero.name}, keys: activeBalance, playerId: currentIdentity.playerId};
        return;
      }
      var requested = session.active.config.players[side].name;
      var slot = profiles.slots[side];
      var person = profiles.people[requested] || Object.keys(profiles.people || {}).map(function(key) { return profiles.people[key]; }).filter(function(item) { return item && item.name === requested; })[0];
      if (!person) {
        try {
          var legacy = JSON.parse(localStorage.getItem("finkPlayerProfiles") || "{}").players || {};
          person = Object.keys(legacy).map(function(key) { return legacy[key]; }).filter(function(item) { return item && item.name === requested; })[0];
          if (person) person = {name: person.name, keys: Number(person.tokens || 0)};
        } catch (error) {}
      }
      person = person || (slot && slot.name === requested ? slot : null) || {name: requested || slot.name, keys: 0};
      var playerName = person.name;
      var activeBalanceMulti = keyBalances.available(playerName);
      var cfgMulti = window.FINK_MONETIZATION;
      if (cfgMulti && cfgMulti.workerUrl && window.FinkEntitlementSession && window.FinkEntitlementClient && playerName) {
        try {
          var sessionClientMulti = window.FinkEntitlementSession.create({baseUrl: cfgMulti.workerUrl});
          var entitlementClientMulti = window.FinkEntitlementClient.create({baseUrl: cfgMulti.workerUrl, session: sessionClientMulti});
          keyBalances.refreshServerBalance(playerName, entitlementClientMulti).then(function() {
            if (session && session.active && session.active.rescueKeys) {
              session.active.rescueKeys[side] = keyBalances.available(playerName);
            }
            render();
          }).catch(function() {});
        } catch (e) {}
      }
      prepared[side] = {person: person, keys: activeBalanceMulti};
    }); } catch (error) { walletFailure = walletErrorText(error); return false; }
    // Read both sides before changing either snapshot, so a second-side wallet
    // failure cannot leave a half-updated match that appears ready to play.
    ["red", "yellow"].forEach(function(side) { if (!prepared[side]) return; var person = prepared[side].person; session.active.config.players[side] = {id: prepared[side].playerId || "profile-" + String(person.name).toLowerCase().replace(/[^a-z0-9]+/g, "-"), name: person.name, kind: "human"}; session.active.rescueKeys[side] = prepared[side].keys; });
    walletFailure = "";
    return true;
  }
  function persist() { matchStore.save(session.savedMatches); }
  function announceSavedGamesChanged() { document.dispatchEvent(new CustomEvent("fink:saved-games-changed")); }
  // Explicitly designate a side as anonymous. This is the ONLY way a side
  // becomes anonymous: the application must call this deliberately. It never
  // infers anonymity from "Player 1"/"Player 2" or any placeholder name, and
  // it never touches match.config.players, profiles, keys, scoreboards, or
  // saved-match configuration.
  function setAnonymousSide(side, isAnonymous) {
    if (!session) return;
    session.anonymousSides = session.anonymousSides || {red: false, yellow: false};
    if (side === "red" || side === "yellow") session.anonymousSides[side] = isAnonymous === true;
  }
  // Read-only accessor for the anonymous designation. Never creates a record.
  function isAnonymousSide(side) {
    return !!(session && session.anonymousSides && session.anonymousSides[side]);
  }
  function playMoveEffects(match) {
    app.audio.playEffect("move");
    if (match.status !== "complete" || (match.winner !== "red" && match.winner !== "yellow")) return;
    app.audio.playEffect(match.config.players[match.winner].kind === "computer" ? "computer-win" : "human-win");
  }
  function recordRefactorScore(match, winner) {
    if (winner !== "red" && winner !== "yellow") return;
    try {
      var key = "fink.refactor.scoreboard.v1", rows = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(rows)) rows = [];
      var player = match.config.players[winner], name = player.name;
      if (isPlaceholderName(name)) return;
      var row = rows.filter(function(item) { return item && item.name === name && item.mode === match.config.mode && item.side === winner; })[0];
      if (!row) { row = {mode: match.config.mode, side: winner, name: name, win: 0, score: 0}; rows.push(row); }
      row.win = Number(row.win || 0) + 1;
      row.score = Number(row.score || 0) + Number(match.config.linkTarget || 4) * 100;
      localStorage.setItem(key, JSON.stringify(rows));
    } catch (error) {}
  }
  function isPlaceholderName(name) { return /^player\s*[12]$/i.test(String(name || "").trim()); }
  function knownPlayer(name) {
    if (isPlaceholderName(name)) return false;
    return !!Object.keys(profiles.people || {}).map(function(key) { return profiles.people[key]; }).filter(function(person) { return person && person.name === name; })[0];
  }
  function isVersusComputer(matchConfig) {
    var players = matchConfig && matchConfig.players;
    return !!(players && ["red", "yellow"].some(function(side) {
      return players[side] && players[side].kind === "computer";
    }));
  }
  function saveLiveGame() {
    if (session.active.status !== "playing") return;
    session = sessions.pauseActiveMatch(session).session;
    session.savedMatches[sessions.configKey(session.active.config)] = session.active;
    persist();
    announceSavedGamesChanged();
    var parkedConfig = session.active.config;
    session = sessions.createSession(parkedConfig);
    session.savedMatches = matchStore.load().savedMatches;
  }
  function playClassicResultVideo(match, humanWon) {
    if (match.resultVideoPlayed) return;
    match.resultVideoPlayed = true;
    var video = document.getElementById("refactor-classic-result-video");
    var media = window.FinkJourneyMedia;
    if (!video || !media || typeof media.battleMedia !== "function") return;
    var resolved = media.battleMedia({appearanceId: "hero-01-blue"}, 0, 0);
    video.src = resolved.src;
    video.hidden = false;
    try { video.load(); video.play(); } catch (e) {}
  }
  function settleWinner(match) {
    var winner = match.winner;
    // A session's numeric match IDs restart when players begin another game.
    // Keep the settlement marker on the completed round instead, so a previous
    // game can never suppress a later Continuous-round score.
    if (winner !== "red" && winner !== "yellow" || match.resultSettled) return;
    var winnerPlayer = match.config.players[winner];
    if (winnerPlayer && winnerPlayer.kind === "computer") {
      recordRefactorScore(match, winner);
      match.resultSettled = true;
      playClassicResultVideo(match, false);
      return;
    }
    var canonicalHuman = match.config.mode === "single" && isVersusComputer(match.config);
    if (!canonicalHuman && !knownPlayer(winnerPlayer.name)) {
      // An explicitly designated anonymous winning side skips the
      // name-registration prompt. No profile, key balance, scoreboard row,
      // or welcome-key award is created for it — consistent with how ordinary
      // placeholders already settle silently. The result is marked settled so
      // repeated render() calls do not re-enter this branch.
      if (session && session.anonymousSides && session.anonymousSides[winner]) {
        match.resultSettled = true;
        return;
      }
      profileDialog.dataset.side = winner;
      profileCopy.textContent = "Enter a player name to save this win.";
      profileDialog.hidden = false;
      profileName.focus();
      return;
    }
    match.rescueKeys[winner] = keyBalances.available(winnerPlayer.name);
    // Settle score/result only after canonical wallet persistence succeeds.
    recordRefactorScore(match, winner);
    match.resultSettled = true;
    // Classic Rescue Key reward: track qualifying wins locally and credit
    // exactly one key when the difficulty threshold is reached. Local-first:
    // the backend is never a prerequisite for awarding a legitimate key.
    if (match.config && Number(match.config.linkTarget) >= 5) {
      var difficulty = classicProgressDifficulty(match.config.difficulty);
      if (!classicProgressData.counts[difficulty]) classicProgressData.counts[difficulty] = 0;
      classicProgressData.counts[difficulty] += 1;
      var count = classicProgressData.counts[difficulty];
      var threshold = Number(classicProgressData.thresholds[difficulty] || 0);
      var previousKeys = Math.floor((count - 1) / threshold);
      var currentKeys = Math.floor(count / threshold);
      if (currentKeys > previousKeys) {
        try {
          core.validateCompletedMatch(match);
          var identity = keyBalances.playerIdentity(winnerPlayer.name);
          var reference = "classic-win:" + identity.playerId + ":" + difficulty + ":" + count;
          keyBalances.applyReward(winnerPlayer.name, 1, reference, "classic-win", {
            match: match,
            victory: count,
            progress: difficulty
          });
        } catch (error) {}
      }
      saveClassicProgress();
    }
    playClassicResultVideo(match, true);
    submitClassicRewardResult(match);
  }
  function render() {
    if (recoveryPending) return;
    var match = session.active;
    if (match.status === "complete") {
      try { settleWinner(match); walletFailure = ""; }
      catch (error) { walletFailure = walletErrorText(error); }
    }
    var legal = {};
    core.legalMoves(match).forEach(function(cell) { legal[cellId(cell.row, cell.column)] = true; });
    var winning = (match.status === "complete" && (match.winner === "red" || match.winner === "yellow")) ? core.winningCells(match, match.winner) : [];
    function isWinningCell(row, column) {
      return winning.some(function(cell) { return cell.row === row && cell.column === column; });
    }
    var board3d = getBoardMode() === "3d";
    board.classList.toggle("fink_3d_board", board3d);
    var html = "<div class='game_board_grid" + (board3d ? " board_3d" : "") + "' role='grid' aria-label='9 by 9 Player versus Player board'>";
    for (var row = 0; row < core.BOARD_SIZE; row += 1) for (var column = 0; column < core.BOARD_SIZE; column += 1) {
      var id = cellId(row, column), side = match.board[id], blocked = match.blocked[id];
      var lastPlayed = match.lastMove && id === cellId(match.lastMove.row, match.lastMove.column);
      var humanTurn = match.config.players[match.turn] && match.config.players[match.turn].kind === "human";
      var rescuable = blocked && match.rescueKeys[match.turn] > 0 && match.status === "playing";
      var playable = legal[id] || rescuable;
      var clickable = !match.paused && humanTurn && playable;
      html += "<button type='button' class='cells" + (side ? " " + side + " clicked" : "") + (blocked ? " blocked" : "") + (lastPlayed ? " last_played" : "") + (isWinningCell(row, column) ? " winning_cell" : "") + (playable ? " enabled" : "") + "' data-classic-cell='" + id + "'" + (clickable ? "" : " disabled") + ">" + (blocked ? "✦" : "") + (side && avatars ? (board3d ? "<span class='scene_piece' data-side='" + side + "'>" + avatars.piece(match.config.players[side], side, match.continuousRound || 0) + "</span>" : avatars.piece(match.config.players[side], side, match.continuousRound || 0)) : "") + "</button>";
    }
    board.innerHTML = html + "</div>";
    board.classList.add("board_ready");
    var simulation = match.config.mode === "simulated";
    red.innerHTML = (avatars ? (match.config.players.red.kind === "computer" ? avatars.monsterBadge(match.config.players.red, "red", match.continuousRound || 0) : avatars.badge(match.config.players.red.name)) : "") + "<span class='refactor_player_name'>" + match.config.players.red.name + "</span> 🔑 " + match.rescueKeys.red;
    yellow.innerHTML = "<span class='refactor_player_name'>" + match.config.players.yellow.name + "</span> 🔑 " + match.rescueKeys.yellow + (avatars ? (match.config.players.yellow.kind === "computer" ? avatars.monsterBadge(match.config.players.yellow, "yellow", match.continuousRound || 0) : avatars.badge(match.config.players.yellow.name)) : "");
    red.setAttribute("aria-label", match.config.players.red.name + ", " + match.rescueKeys.red + " Rescue Keys");
    yellow.setAttribute("aria-label", match.config.players.yellow.name + ", " + match.rescueKeys.yellow + " Rescue Keys");
    linksPill.textContent = "Links · " + match.config.linkTarget;
    renderClassicProgress(classicProgressDifficultyOverride || match.config.difficulty);
    var computerMatch = !simulation && (match.config.players.red.kind === "computer" || match.config.players.yellow.kind === "computer");
    heading.textContent = simulation ? "Computer simulation" : computerMatch ? "Play against computer" : match.config.mode === "continuous" ? "Friends continuous play" : "Friends single play";
    roundPill.textContent = match.config.mode === "single" ? (computerMatch ? "Players · 1 + CPU" : "Players · 2") : "Round · " + (match.continuousRound || 1);
    modePill.textContent = "Mode · " + (simulation ? "Simulated" : match.config.mode === "continuous" ? "Continuous" : "Single");
    start.hidden = match.status === "playing" || simulation || (match.status === "complete" && resultPending);
    if (simulation) {
      start.hidden = match.status !== "complete";
      start.textContent = match.status === "complete" ? "Continue simulation" : "Start game";
    }
    restart.hidden = !simulation || match.status === "setup";
    pause.hidden = (match.config.mode !== "simulated" && match.config.mode !== "continuous") || match.status === "setup";
    pause.textContent = simulation ? (simulationPaused ? "Resume simulation" : "Pause simulation") : (match.paused ? "Resume game" : "Pause game");
    choice.hidden = true;
    status.hidden = match.status !== "complete" || !resultPending;
    if (match.status === "setup") { turn.removeAttribute("data-side"); turn.textContent = "Ready to start"; status.textContent = ""; start.textContent = "Start game"; }
    else if (match.status === "playing" && match.paused) { turn.removeAttribute("data-side"); turn.textContent = "Game paused — resume when ready"; status.textContent = "This game is saved in Saved games."; }
    else if (match.status === "playing") { turn.setAttribute("data-side", match.turn); turn.textContent = match.config.players[match.turn].name + "'s turn"; status.textContent = ""; }
    else { turn.setAttribute("data-side", match.winner === "yellow" ? "yellow" : "red"); turn.textContent = match.winner === "draw" ? "Draw" : winnerLabel(match); status.textContent = simulation ? "Simulation round complete." : match.winner === "draw" ? "Draw" : winnerLabel(match); start.textContent = simulation ? "Continue simulation" : match.config.mode === "continuous" ? "Next round" : "Play again"; }
    boardChaos.sync(match.status === "playing" && !match.paused);
    if (walletFailure) { status.hidden = false; status.textContent = walletFailure; }
    else if (computerTurnFailure) { status.hidden = false; status.textContent = computerTurnFailure; }
  }
  function cancelComputer() { if (timer) { clearTimeout(timer); timer = null; } }
  /*
   * The simulation pause belongs to the simulation session.
   *
   * A Simulation that was paused (or a restored simulation snapshot that was
   * paused) leaves the flag set for the rest of the app session. The flag
   * must never silence a Classic match: with it set, the computer turn of a
   * Classic match was never scheduled, so the board sat on the computer's
   * turn with every cell disabled and no message. The flag therefore only
   * applies while the current match is itself a simulation.
   */
  function simulationIsPaused() {
    return !!(simulationPaused && session && session.active && session.active.config &&
      session.active.config.mode === "simulated");
  }
  /*
   * True when the CURRENT match is still waiting for a computer turn. A
   * rejected scheduled callback must not abandon such a match: the computer
   * turn is re-armed instead, so a stale timer can never leave the board
   * stuck on the computer's turn with no reply.
   */
  function waitingForComputerTurn() {
    if (!session || !session.active || session.active.status !== "playing" || session.active.paused) return false;
    if (simulationIsPaused() || rescuePersistenceBlocked) return false;
    var effect = sessions.activeTurnEffect(session);
    return !!(effect && effect.type === "schedule-computer-turn");
  }
  /*
   * Re-arm the computer turn for the current match after a stale callback.
   * The attempt count is bounded so a match that genuinely cannot continue
   * reports the failure instead of looping forever.
   */
  function rearmComputerTurn() {
    if (!waitingForComputerTurn()) return false;
    if (computerTurnRearms >= 3) return false;
    computerTurnRearms += 1;
    scheduleComputer();
    return true;
  }
  function scheduleResultAnnouncement() {
    if (!session || session.active.status !== "complete" || session.active.config.mode === "simulated" || resultTimer || resultPending) return;
    resultPending = true;
    render();
    resultTimer = setTimeout(function() {
      resultTimer = null;
      resultPending = false;
      if (session.active.config.mode === "continuous" && profileDialog.hidden) { nextRound(); return; }
      render();
    }, 2500);
  }
  function computerDelay(pace) { return {relaxed: 900, normal: 500, fast: 280, rapid: 140}[pace] || 500; }
  function nextRound() {
    if (walletFailure) { render(); return; }
    if (simulationPaused || session.active.paused) return;
    cancelComputer();
    var nextRoundNumber = (session.active.continuousRound || 1) + 1;
    if (config.mode === "simulated") {
      config.linkTarget = simulationTarget(nextRoundNumber);
      config.difficulty = simulationDifficulty();
      session.active.config.linkTarget = config.linkTarget;
      session.active.config.difficulty = config.difficulty;
    }
    session = sessions.replayActiveMatch(session, roundOptions(nextRoundNumber)).session;
    session.active.continuousRound = session.active.config.mode === "single" ? 1 : nextRoundNumber;
    applyProfiles();
    startGame();
  }
  function scheduleComputer() {
    cancelComputer();
    if (recoveryPending || rescuePersistenceBlocked || session.active.paused) return;
    // A paused Simulation must not silence a Classic match: the pause belongs
    // to the simulation session only.
    if (simulationIsPaused()) return;
    var effect = sessions.activeTurnEffect(session);
    if (effect.type !== "schedule-computer-turn") return;
    var matchId = effect.matchId;
    var side = effect.side;
    var scheduledMatch = session.active;
    timer = setTimeout(function() {
      timer = null;
      // The callback must belong to the CURRENT match and to the side that is
      // still the computer. The session module compares the stable match
      // identity (matchUid) together with the match id, status, pause state,
      // turn and participant kind, so a stale timer can neither play for a
      // human, apply twice, nor act on a different match.
      if (!sessions.isScheduledComputerTurnCurrent(session, scheduledMatch, matchId, side) || rescuePersistenceBlocked) {
        // A rejected callback must never leave the current match stuck on the
        // computer's turn. If the CURRENT match is still waiting for a computer
        // turn, re-arm it instead of abandoning it. A match that no longer
        // waits for the computer needs nothing and stays silent.
        if (rearmComputerTurn()) return;
        if (waitingForComputerTurn()) {
          computerTurnFailure = "The computer could not complete its turn. Please restart the match.";
          render();
        }
        return;
      }
      var transition;
      try { transition = sessions.applyComputerTurn(session, computer); }
      catch (error) { transition = {applied: false, event: {reason: error && error.message}}; }
      if (!transition || !transition.applied) {
        computerTurnFailure = "The computer could not complete its turn. Please restart the match.";
        render();
        return;
      }
      computerTurnFailure = "";
      computerTurnRearms = 0;
      session = transition.session;
      playMoveEffects(session.active);
      persistSimulation();
      render();
      if (session.active.status === "complete") {
        if (session.active.config.mode === "simulated") { persistSimulation(); timer = setTimeout(nextRound, 2000); }
        else scheduleResultAnnouncement();
      }
      else scheduleComputer();
    }, computerDelay(session.active.config.pace));
  }
  function startGame() {
    if (walletFailure) { status.hidden = false; status.textContent = walletFailure; return; }
    // Continuous matches own their round loop. Saved games are resumed from the
    // Saved Games board, never injected into a new round by this start path.
    if (session.active.config.mode === "continuous") {
      choice.hidden = true;
      session = sessions.startActiveMatch(session).session;
      render();
      scheduleComputer();
      return;
    }
    var prepared = sessions.prepareStart(session);
    session = prepared.session;
    if (prepared.event.type === "choose-saved-match") {
      choice.hidden = false;
      start.hidden = true;
      status.textContent = "A saved game is available.";
      return;
    }
    session = sessions.startActiveMatch(session).session;
    render();
    persistSimulation();
    scheduleComputer();
  }
  document.addEventListener("fink:board-mode-changed", function(event) {
    var mode = event.detail && event.detail.mode;
    if (mode !== "2d" && mode !== "3d") return;
    if (window.location.hash !== "#classic") return;
    if (!session.active) return;
    var board3d = mode === "3d";
    board.classList.toggle("fink_3d_board", board3d);
    render();
  });

  start.addEventListener("click", function() {
    if (session.active.status === "complete") {
      nextRound(); return;
    }
    startGame();
  });
  pause.addEventListener("click", function() {
    if (session.active.config.mode === "simulated") {
      simulationPaused = !simulationPaused;
      if (simulationPaused) cancelComputer();
      persistSimulation();
    } else if (session.active.paused) {
      session = sessions.resumeActiveMatch(session).session;
      persist();
      announceSavedGamesChanged();
    } else {
      session = sessions.pauseActiveMatch(session).session;
      session.savedMatches[sessions.configKey(session.active.config)] = session.active;
      persist();
      announceSavedGamesChanged();
      cancelComputer();
    }
    render();
    persistSimulation();
    if (!simulationPaused && !session.active.paused) scheduleComputer();
  });
  /*
   * Read-only resolver for a named human player's canonical Rescue Key
   * balance. A parked match keeps the balance it had when it was saved, and
   * the canonical wallet can change while it is parked (a Journey realm
   * reward, a rescue spend in another match, a daily check-in). Both resume
   * paths use this resolver so a resumed match shows the current canonical
   * balance for its human sides instead of the parked number.
   *
   * A wallet that cannot be read safely yields null, which keeps the parked
   * balance rather than inventing one.
   */
  function canonicalBalance(name) {
    try { return keyBalances.available(name); }
    catch (error) { walletFailure = walletErrorText(error); return null; }
  }
  choice.addEventListener("click", function(event) {
    var action = event.target.getAttribute("data-classic-choice");
    if (!action) return;
    // The session module refreshes only the human sides' balance snapshot; the
    // board, turn, status and history of the restored match are untouched.
    session = sessions.chooseSavedMatch(session, action, canonicalBalance).session;
    persist();
    if (session.active.status === "setup") { applyProfiles(); startGame(); } else { render(); scheduleComputer(); }
  });
  board.addEventListener("click", async function(event) {
    if (rescuePersistenceBlocked) { render(); return; }
    var target = event.target.closest ? event.target.closest("[data-classic-cell]") : event.target;
    var cell = target && target.getAttribute("data-classic-cell");
    if (!cell || session.active.status !== "playing") return;
    var previous = session.active, isRescue = !!previous.blocked[cell];
    var result = isRescue ? core.rescueBlockedCell(previous, previous.turn, cell) : core.playMove(previous, previous.turn, cell);
    session.active = result.state;
    if (isRescue && result.event && result.event.type !== "rejected" && result.event.side &&
        previous.config.players[result.event.side].kind === "human") {
      var player = previous.config.players[result.event.side];
      var side = result.event.side;
      var reference = "classic-rescue:" + keyBalances.playerIdentity(player.name).playerId + ":" +
        String(session.active.matchUid) + ":" + String(previous.moves.length) + ":" + cell;
      var pending = {
        matchUid: session.active.matchUid,
        cell: cell,
        balance: result.state.rescueKeys[side],
        authorization: result,
        previousMatch: previous,
        reference: reference,
        source: "classic-rescue",
        playerName: player.name,
        round: session.active.continuousRound || 1,
        side: side
      };
      var outcome = await classicRescueTransactionApi.commit({
        pending: pending,
        match: session.active,
        keyBalanceStore: keyBalances,
        matchStore: matchStore,
        savedMatches: session.savedMatches,
        persistRecoveredMatch: persistRecoveredClassicMatch
      });
      if (!outcome.ok) {
        session.active = previous;
        if (outcome.paid && outcome.blocked) {
          // Ambiguous or blocked recovery: retain evidence, block further moves,
          // and report the wallet outcome as uncertain. Never treat missing
          // recovery evidence as proof the debit did not occur.
          rescuePersistenceBlocked = true;
          pendingRescue = pending;
          walletFailure = "Rescue Key spend outcome uncertain — your move is retained and will be recovered on reload.";
        } else {
          walletFailure = walletErrorText({code: outcome.reason});
        }
        render();
        return;
      }
      result.state.rescueKeys[result.event.side] = outcome.balance;
      session.active.rescueKeys[result.event.side] = outcome.balance;
    }
    playMoveEffects(session.active);
    persistSimulation();
    render();
    if (session.active.status === "complete") scheduleResultAnnouncement();
    else scheduleComputer();
  });
  profileForm.addEventListener("submit", function(event) {
    event.preventDefault();
    var side = profileDialog.dataset.side;
    var name = profileName.value.trim();
    if (!side || !name) return;
    if (isPlaceholderName(name)) {
      profileCopy.textContent = "Please enter a new player name, not Player 1 or Player 2.";
      profileName.focus();
      return;
    }
    var currentKeys;
    try { currentKeys = keyBalances.reconcile(name); }
    catch (error) { profileCopy.textContent = walletErrorText(error); return; }
    profiles.slots[side] = {name: name, named: true};
    profiles.people[name] = {name: name};
    session.active.config.players[side].name = name;
    session.active.rescueKeys[side] = currentKeys;
    profileStore.save(profiles);
    recordRefactorScore(session.active, side);
    session.active.resultSettled = true;
    profileName.value = "";
    profileDialog.hidden = true;
    if (session.active.config.mode === "continuous" && session.active.status === "complete") nextRound();
    else render();
  });
  var computerDialog = document.getElementById("refactor-classic-computer-dialog");
  var computerForm = document.getElementById("refactor-classic-computer-form");
  var setupMode = "computer";
  var setupHeading = document.getElementById("refactor-classic-computer-heading");
  var setupCopy = document.getElementById("refactor-classic-setup-copy");
  var humanSideRow = document.getElementById("refactor-classic-human-side-row");
  var difficultyRow = document.getElementById("refactor-classic-computer-difficulty-row");
  var paceRow = document.getElementById("refactor-classic-computer-pace-row");
  var friendRedRow = document.getElementById("refactor-classic-friend-red-row");
  var friendYellowRow = document.getElementById("refactor-classic-friend-yellow-row");
  var friendRed = document.getElementById("refactor-classic-friend-red");
  var friendYellow = document.getElementById("refactor-classic-friend-yellow");
  var computerHumanRow = document.getElementById("refactor-classic-computer-human-row");
  var computerHuman = document.getElementById("refactor-classic-computer-human");
  var computerDifficulty = document.getElementById("refactor-classic-computer-difficulty");
  var newComputerRow = document.getElementById("refactor-classic-new-computer-row");
  var newComputer = document.getElementById("refactor-classic-new-computer");
  var newFriendRedRow = document.getElementById("refactor-classic-new-friend-red-row");
  var newFriendRed = document.getElementById("refactor-classic-new-friend-red");
  var newFriendYellowRow = document.getElementById("refactor-classic-new-friend-yellow-row");
  var newFriendYellow = document.getElementById("refactor-classic-new-friend-yellow");
  function registeredPeople() {
    var names = {};
    Object.keys(profiles.people || {}).forEach(function(key) { var person = profiles.people[key]; if (person && person.name && !isPlaceholderName(person.name) && !/^computer(?:\s|$)/i.test(person.name)) names[person.name] = true; });
    [profiles.slots.red, profiles.slots.yellow].forEach(function(slot) { if (slot && slot.named && slot.name && !isPlaceholderName(slot.name)) names[slot.name] = true; });
    try {
      var legacy = JSON.parse(localStorage.getItem("finkPlayerProfiles") || "{}").players || {};
      Object.keys(legacy).forEach(function(key) { var person = legacy[key]; if (person && person.name && !/^computer(?:\s|$)/i.test(person.name) && !isPlaceholderName(person.name)) names[person.name] = true; });
    } catch (error) {}
    return Object.keys(names).sort(function(a, b) { return a.localeCompare(b); });
  }
  function fillFriendChoices() {
    var names = registeredPeople();
    [friendRed, friendYellow].forEach(function(select, index) {
      var fallback = index === 0 ? profiles.slots.red.name : profiles.slots.yellow.name;
      select.innerHTML = "<option value='__new__'>Create a new player…</option>" + names.map(function(name) { return "<option value='" + name.replace(/'/g, "&#39;") + "'>" + name.replace(/</g, "&lt;") + "</option>"; }).join("");
      select.value = names.indexOf(fallback) >= 0 ? fallback : "__new__";
    });
    computerHuman.innerHTML = "<option value='__new__'>Create a new player…</option>" + names.map(function(name) { return "<option value='" + name.replace(/'/g, "&#39;") + "'>" + name.replace(/</g, "&lt;") + "</option>"; }).join("");
    computerHuman.value = names.indexOf(profiles.slots.red.name) >= 0 ? profiles.slots.red.name : "__new__";
    updateNewPlayerFields();
  }
  function updateNewPlayerFields() {
    newComputerRow.hidden = true;
    newFriendRedRow.hidden = setupMode === "computer" || friendRed.value !== "__new__";
    newFriendYellowRow.hidden = setupMode === "computer" || friendYellow.value !== "__new__";
  }
  function selectedPlayer(select, input) {
    return select.value === "__new__" ? input.value.trim() : select.value;
  }
  function createPlayer(name, side) {
    if (!name || isPlaceholderName(name)) return false;
    var existing = profiles.people[name], keys;
    try { keys = keyBalances.reconcile(name, existing && existing.keys || 0); }
    catch (error) { setupCopy.textContent = walletErrorText(error); walletFailure = walletErrorText(error); return false; }
    if (!profiles.people[name]) profiles.people[name] = {name: name};
    profiles.slots[side] = {name: name, named: true};
    profileStore.save(profiles);
    return true;
  }
  function openSetup(mode) {
    setupMode = mode;
    var computerMatch = mode === "computer";
    setupHeading.textContent = computerMatch ? "Computer game setup" : mode === "continuous" ? "Continuous friend game setup" : "Friend game setup";
    setupCopy.textContent = computerMatch ? "Classic will use your active Journey player. Choose your colour and match settings." : "Choose existing players or create new players, then choose the links required to win.";
    humanSideRow.hidden = !computerMatch;
    computerHumanRow.hidden = true;
    friendRedRow.hidden = computerMatch;
    friendYellowRow.hidden = computerMatch;
    difficultyRow.hidden = !computerMatch;
    paceRow.hidden = !computerMatch;
    fillFriendChoices();
    computerDialog.hidden = false;
  }
  document.getElementById("refactor-open-classic").addEventListener("click", function() { openSetup("single"); });
  document.getElementById("refactor-open-classic-continuous").addEventListener("click", function() { openSetup("continuous"); });
  document.getElementById("refactor-open-classic-computer").addEventListener("click", function() { openSetup("computer"); });
  computerHuman.addEventListener("change", updateNewPlayerFields);
  computerDifficulty.addEventListener("change", function() {
    classicProgressDifficultyOverride = computerDifficulty.value;
    renderClassicProgress(classicProgressDifficultyOverride);
  });
  friendRed.addEventListener("change", updateNewPlayerFields);
  friendYellow.addEventListener("change", updateNewPlayerFields);
  document.getElementById("refactor-classic-computer-cancel").addEventListener("click", function() { computerDialog.hidden = true; });
  computerForm.addEventListener("submit", function(event) {
    event.preventDefault();
    var humanSide = document.getElementById("refactor-classic-human-side").value;
    var humanName = "";
    var redName = selectedPlayer(friendRed, newFriendRed);
    var yellowName = selectedPlayer(friendYellow, newFriendYellow);
    if (setupMode === "computer") {
      try {
        var activeHero = heroStore.readActive();
        if (!activeHero || !activeHero.name) throw new Error("active-journey-player-unavailable");
        keyBalances.playerIdentity(activeHero.name);
        humanName = activeHero.name;
      } catch (error) {
        setupCopy.textContent = walletErrorText(error);
        return;
      }
    }
    if ((setupMode !== "computer" && (!redName || !yellowName || isPlaceholderName(redName) || isPlaceholderName(yellowName) || redName === yellowName))) {
      setupCopy.textContent = "Choose an existing player or enter different new player names. Player 1 and Player 2 are not player names.";
      return;
    }
    if (setupMode !== "computer" && (!createPlayer(redName, "red") || !createPlayer(yellowName, "yellow"))) return;
    if (!setMode(setupMode, {humanSide: humanSide, humanName: humanName, redName: redName, yellowName: yellowName, linkTarget: document.getElementById("refactor-classic-computer-link-target").value, difficulty: document.getElementById("refactor-classic-computer-difficulty").value, pace: document.getElementById("refactor-classic-computer-pace").value})) return;
    computerDialog.hidden = true;
    app.router.navigate("classic");
    var opening = sessions.startComputerOpening(session);
    if (opening.started) {
      session = opening.session;
      render();
      scheduleComputer();
    }
  });
  document.getElementById("refactor-open-simulation").addEventListener("click", function() {
    if (config.mode !== "simulated") restoreSimulation();
    if (config.mode === "simulated" && session.active.config.mode === "simulated" && session.active.status !== "setup") {
      app.router.navigate("classic");
      if (session.active.status === "playing" && !simulationPaused) scheduleComputer();
      return;
    }
    setMode("simulated");
    app.router.navigate("classic");
    // Simulations have no human Start button: launch their first computer turn
    // as part of entering the mode.
    startGame();
  });
  document.getElementById("refactor-classic-restart").addEventListener("click", function() {
    clearSimulation();
    setMode("simulated");
    app.router.navigate("classic");
    startGame();
  });
  document.addEventListener("fink:resume-saved-game", function(event) {
    var key = event.detail && event.detail.key;
    var saved = key && matchStore.load().savedMatches[key];
    if (!saved) return;
    // CR-072: do not restore a saved match that pits two human players against
    // each other. Saved data is preserved untouched; only restoration is
    // blocked. Matches with at least one computer participant are unaffected.
    if (saved.config && saved.config.players) {
      var p1 = saved.config.players.red;
      var p2 = saved.config.players.yellow;
      if (p1 && p2 && p1.kind === "human" && p2.kind === "human") return;
    }
    cancelComputer();
    config = saved.config;
    session = sessions.createSession(config);
    session.savedMatches = matchStore.load().savedMatches;
    delete session.savedMatches[key];
    persist();
    session.active = saved;
    delete session.active.paused;
    // The Saved Games board is a second entry point into the same parked
    // match, so it needs the same read-only balance refresh as the in-game
    // saved-match chooser. Only the human sides' balance snapshot changes;
    // the board, turn, status, history and identity are left as they were.
    sessions.refreshHumanBalances(session.active, canonicalBalance);
    session.phase = "playing";
    recoverPendingRescue().then(function() {
      recoveryPending = false;
      app.router.navigate("classic");
      announceSavedGamesChanged();
      render();
      scheduleComputer();
    });
  });
  document.addEventListener("fink:delete-saved-game", function(event) {
    var key = event.detail && event.detail.key;
    if (!key) return;
    delete session.savedMatches[key];
    persist();
    announceSavedGamesChanged();
  });
  document.addEventListener("fink:route-changed", function(event) {
    if (!event.detail || event.detail.route !== "classic") {
      cancelComputer();
      boardChaos.stop();
      // A Simulation is an in-memory spectator session. Keep its board and
      // explicit pause state intact while Settings or another view is shown.
      if (session.active.config.mode === "simulated") { persistSimulation(); return; }
      // Never clear unresolved recovery on route change: evidence is retained
      // until a successful journal clear completes the spend.
      if (rescuePersistenceBlocked && pendingRescue) {
        saveLiveGame();
        return;
      }
      saveLiveGame();
      return;
    }
    render();
    scheduleComputer();
    persistSimulation();
    refreshClassicProgress(config.difficulty);
  });
  restoreSimulation();
  applyProfiles();
  loadClassicProgress();
  // Do not render a playable Classic board until any matching recovery has
  // either restored the paid move or placed the session behind its safety gate.
  recoverPendingRescue().then(function() {
    recoveryPending = false;
    render();
    scheduleComputer();
  });
  // Expose the per-side anonymous-session designation API on the shell so the
  // application can explicitly mark a side as anonymous. This is the ONLY way
  // a side becomes anonymous; it never infers anonymity from placeholder
  // names and never touches match.config.players, profiles, heroes, keys,
  // scoreboards, or saved-match configuration.
  window.FinkRefactorClassicView = {
    setAnonymousSide: setAnonymousSide,
    isAnonymousSide: isAnonymousSide,
    getActiveMatch: function() { return session && session.active; },
    getActiveMatchId: function() { return session && session.activeMatchId; }
  };

  // React to wallet changes from other views (Journey battle, Rescue Keys Store, etc.)
  if (typeof document.addEventListener === "function") {
    document.addEventListener("fink:wallet-changed", function(event) {
      var detail = event.detail || {};
      if (!detail.playerName || !session || !session.active) return;
      if (session.active.config.players.red &&
          session.active.config.players.red.name === detail.playerName) {
        session.active.rescueKeys.red = keyBalances.available(detail.playerName);
      }
      if (session.active.config.players.yellow &&
          session.active.config.players.yellow.name === detail.playerName) {
        session.active.rescueKeys.yellow = keyBalances.available(detail.playerName);
      }
      render();
    });
  }
})();
