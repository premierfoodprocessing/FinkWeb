/* Fink match-session lifecycle. Depends only on FinkGameCore. */
(function(root, factory) {
  var api = factory(root.FinkGameCore || (typeof require === "function" ? require("./game-core.js") : null));
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkMatchSession = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(core) {
  "use strict";
  if (!core) throw new Error("FinkGameCore is required before FinkMatchSession");

  function copy(value) { return JSON.parse(JSON.stringify(value)); }

  function generateMatchUid() {
    return "match-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function configKey(configInput) {
    var config = core.normalizeConfig(configInput);
    return JSON.stringify({
      mode: config.mode,
      linkTarget: config.linkTarget,
      difficulty: config.difficulty,
      pace: config.pace,
      red: config.players.red.id,
      yellow: config.players.yellow.id
    });
  }

  function createSession(config, options) {
    var active = core.createMatch(config, options);
    active.matchUid = generateMatchUid();
    return {
      version: 1,
      phase: "setup",
      activeMatchId: 1,
      nextMatchId: 2,
      nextStartingSide: core.otherSide(active.startingSide),
      active: active,
      draftConfig: null,
      pendingConfig: null,
      savedMatches: {}
    };
  }

  function beginSettings(session) {
    var next = copy(session);
    next.draftConfig = copy(next.active.config);
    return {session: next, event: {type: "settings-opened"}};
  }

  function stageConfig(session, config) {
    var next = copy(session);
    if (!next.draftConfig) return {session: next, event: {type: "rejected", reason: "settings-not-open"}};
    next.draftConfig = core.normalizeConfig(config);
    return {session: next, event: {type: "settings-staged"}};
  }

  function closeSettings(session) {
    var next = copy(session);
    if (!next.draftConfig) return {session: next, event: {type: "rejected", reason: "settings-not-open"}};
    var unchanged = configKey(next.draftConfig) === configKey(next.active.config);
    if (unchanged) {
      next.draftConfig = null;
      return {session: next, event: {type: "settings-closed"}};
    }
    next.pendingConfig = next.draftConfig;
    next.draftConfig = null;
    next.phase = "confirming-change";
    return {session: next, event: {type: "confirm-match-change", canSave: next.active.status === "playing"}};
  }

  function cancelSettings(session) {
    var next = copy(session);
    next.draftConfig = null;
    return {session: next, event: {type: "settings-cancelled"}};
  }

  function newMatchForPending(next) {
    next.active = core.createMatch(next.pendingConfig, {startingSide: next.nextStartingSide});
    next.active.matchUid = generateMatchUid();
    next.nextStartingSide = core.otherSide(next.nextStartingSide);
    next.pendingConfig = null;
    next.phase = "setup";
    next.activeMatchId = next.nextMatchId;
    next.nextMatchId += 1;
  }

  function activeTurnEffect(session) {
    var effect = core.turnEffect(session.active);
    effect.matchId = session.activeMatchId;
    return effect;
  }

  function startActiveMatch(session) {
    var next = copy(session);
    var started = core.startMatch(next.active);
    next.active = started.state;
    if (started.event.type !== "started") return {session: next, event: started.event};
    next.phase = "playing";
    return {session: next, event: started.event, effect: activeTurnEffect(next)};
  }

  // A computer-first PvC setup must leave setup state without waiting for a
  // board click; return the ordinary start transition so the view can dispatch
  // the same turn effect used after every later move.
  function startComputerOpening(session) {
    if (!session || !session.active || session.active.status !== "setup" ||
        !session.active.config.players[session.active.turn] ||
        session.active.config.players[session.active.turn].kind !== "computer")
      return {session: session, started: false, event: {type: "human-opening"}};
    var started = startActiveMatch(session);
    started.started = started.event && started.event.type === "started";
    return started;
  }

  // Execute one computer turn from the same turn-effect decision used by the
  // scheduler. Selecting once prevents a validation choice and applied choice
  // from diverging, and returning a new session lets callbacks reject stale work.
  function applyComputerTurn(session, computer) {
    var effect = session && session.active && activeTurnEffect(session);
    if (!effect || effect.type !== "schedule-computer-turn" || !computer ||
        typeof computer.chooseMove !== "function")
      return {session: session, applied: false, event: {type: "not-computer-turn"}};
    var source = session.active;
    var rescue = computer.chooseRescueMove && computer.chooseRescueMove(source);
    var result;
    if (rescue) result = core.rescueBlockedCell(source, source.turn, rescue);
    else {
      var choice = computer.chooseMove(source);
      if (!choice) return {session: session, applied: false, event: {type: "no-computer-move"}};
      result = core.playMove(source, source.turn, choice);
    }
    if (!result || !result.event || result.event.type === "rejected")
      return {session: session, applied: false, event: result && result.event || {type: "invalid-computer-move"}};
    var next = copy(session);
    next.active = result.state;
    return {session: next, applied: true, event: result.event, effect: activeTurnEffect(next)};
  }

  /*
   * Two match states describe the same match when they carry the same stable
   * match UID.
   *
   * The check used to compare the match STATE OBJECT. A session transition
   * (starting a match, applying a computer turn, resuming a saved match)
   * replaces the state object with an equivalent copy, so an object
   * comparison rejected legitimate computer turns for the very same match and
   * silently abandoned the computer's move. The UID survives every copy and
   * is unique per match, so a callback that belongs to a different match is
   * still rejected. A state without a UID (a legacy record) falls back to the
   * object comparison.
   */
  function sameMatchIdentity(first, second) {
    if (!first || !second) return false;
    var firstUid = first.matchUid, secondUid = second.matchUid;
    if (firstUid && secondUid) return firstUid === secondUid;
    return first === second;
  }

  // A scheduled timeout belongs to one exact active state and side. This
  // rejects callbacks left behind by pause, navigation, replacement, or an
  // earlier callback that already advanced the match.
  function isScheduledComputerTurnCurrent(session, match, matchId, side) {
    if (!session || !match || !session.active) return false;
    var current = session.active;
    if (!sameMatchIdentity(current, match)) return false;
    if (session.activeMatchId !== matchId) return false;
    if (current.status !== "playing") return false;
    if (current.paused) return false;
    if (current.turn !== side) return false;
    var player = current.config && current.config.players && current.config.players[side];
    return !!(player && player.kind === "computer");
  }

  function prepareStart(session) {
    var next = copy(session);
    if (next.active.status !== "setup") return {session: next, event: {type: "rejected", reason: "match-not-in-setup"}};
    var key = configKey(next.active.config);
    if (!next.savedMatches[key]) return {session: next, event: {type: "ready-to-start"}};
    next.pendingConfig = copy(next.active.config);
    next.phase = "choosing-saved-match";
    return {session: next, event: {type: "choose-saved-match"}};
  }

  function replayActiveMatch(session, options) {
    var next = copy(session);
    if (next.active.status !== "complete") return {session: next, event: {type: "rejected", reason: "match-not-complete"}};
    options = copy(options || {});
    options.startingSide = next.nextStartingSide;
    next.active = core.createMatch(next.active.config, options);
    next.nextStartingSide = core.otherSide(next.nextStartingSide);
    next.phase = "setup";
    next.activeMatchId = next.nextMatchId;
    next.nextMatchId += 1;
    return {session: next, event: {type: "replay-ready"}};
  }

  function pauseActiveMatch(session) {
    var next = copy(session);
    if (next.active.status !== "playing") return {session: next, event: {type: "rejected", reason: "match-not-playing"}};
    next.active.paused = true;
    next.phase = "paused";
    return {session: next, event: {type: "match-paused"}, effect: {type: "cancel-match-effects", matchId: next.activeMatchId}};
  }

  function resumeActiveMatch(session) {
    var next = copy(session);
    if (!next.active.paused) return {session: next, event: {type: "rejected", reason: "match-not-paused"}};
    delete next.active.paused;
    next.phase = "playing";
    return {session: next, event: {type: "match-resumed"}, effect: activeTurnEffect(next)};
  }

  function confirmMatchChange(session, action) {
    var next = copy(session);
    if (next.phase !== "confirming-change" || !next.pendingConfig) return {session: next, event: {type: "rejected", reason: "no-pending-change"}};
    if (action === "cancel") {
      next.pendingConfig = null;
      next.phase = next.active.status === "playing" ? "playing" : "setup";
      return {session: next, event: {type: "change-cancelled"}};
    }
    if (action !== "save-and-start" && action !== "start-new") return {session: next, event: {type: "rejected", reason: "unknown-change-action"}};
    var cancelledMatchId = next.activeMatchId;
    if (action === "save-and-start" && next.active.status === "playing") next.savedMatches[configKey(next.active.config)] = copy(next.active);
    var destinationKey = configKey(next.pendingConfig);
    if (next.savedMatches[destinationKey]) {
      next.phase = "choosing-saved-match";
      return {session: next, event: {type: "choose-saved-match"}, effect: {type: "cancel-match-effects", matchId: cancelledMatchId}};
    }
    newMatchForPending(next);
    return {session: next, event: {type: "new-match-ready"}, effect: {type: "cancel-match-effects", matchId: cancelledMatchId}};
  }

  /*
   * Refresh the human sides' Rescue Key balance snapshot from the canonical
   * wallet.
   *
   * A parked match keeps the balance it had when it was saved, and the wallet
   * can change while a match is parked (a Journey realm reward, a rescue spend
   * in another match, a daily check-in). Replaying that stored number would
   * show a stale balance pill, so a resumed match re-reads the wallet.
   *
   * Only the balance snapshot is touched: the board, turn, status, move
   * history and match identity are left exactly as they were. The resolver is
   * optional and read-only; returning null or a non-numeric value (an
   * unreadable wallet) keeps the parked balance rather than guessing one.
   */
  function refreshHumanBalances(match, resolveBalance) {
    if (!match || typeof resolveBalance !== "function") return match;
    if (!match.rescueKeys) return match;
    ["red", "yellow"].forEach(function(side) {
      var player = match.config && match.config.players && match.config.players[side];
      if (!player || player.kind !== "human") return;
      var balance = resolveBalance(player.name, player);
      if (balance === null || balance === undefined) return;
      var amount = Number(balance);
      if (!isFinite(amount)) return;
      match.rescueKeys[side] = Math.max(0, Math.floor(amount));
    });
    return match;
  }

  function chooseSavedMatch(session, action, resolveBalance) {
    var next = copy(session);
    if (next.phase !== "choosing-saved-match" || !next.pendingConfig) return {session: next, event: {type: "rejected", reason: "no-saved-match-choice"}};
    var destinationKey = configKey(next.pendingConfig);
    if (action === "resume") {
      next.active = next.savedMatches[destinationKey];
      delete next.active.paused;
      // The parked snapshot can hold a balance the wallet has since changed.
      // Refresh it in place so the active match and its saved record stay the
      // same object, and no board, turn or history is disturbed.
      refreshHumanBalances(next.active, resolveBalance);
      next.pendingConfig = null;
      next.phase = next.active.status === "playing" ? "playing" : "setup";
      next.activeMatchId = next.nextMatchId;
      next.nextMatchId += 1;
      return {session: next, event: {type: "match-resumed"}, effect: activeTurnEffect(next)};
    }
    if (action === "start-new") {
      delete next.savedMatches[destinationKey];
      newMatchForPending(next);
      return {session: next, event: {type: "new-match-ready"}};
    }
    return {session: next, event: {type: "rejected", reason: "unknown-saved-match-action"}};
  }

  return {
    configKey: configKey,
    createSession: createSession,
    prepareStart: prepareStart,
    startActiveMatch: startActiveMatch,
    startComputerOpening: startComputerOpening,
    applyComputerTurn: applyComputerTurn,
    isScheduledComputerTurnCurrent: isScheduledComputerTurnCurrent,
    replayActiveMatch: replayActiveMatch,
    pauseActiveMatch: pauseActiveMatch,
    resumeActiveMatch: resumeActiveMatch,
    activeTurnEffect: activeTurnEffect,
    beginSettings: beginSettings,
    cancelSettings: cancelSettings,
    stageConfig: stageConfig,
    closeSettings: closeSettings,
    confirmMatchChange: confirmMatchChange,
    chooseSavedMatch: chooseSavedMatch,
    refreshHumanBalances: refreshHumanBalances
  };
});
