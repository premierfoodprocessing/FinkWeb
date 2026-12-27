/*
 * Read-only boundary between the refactored match flow and existing Journey
 * storage.  Do not call the legacy Journey reader here: it migrates and writes
 * records as a side effect, which is unsafe until the Journey hand-off owns a
 * completed-result transaction.
 */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkJourneyStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";

  var ACTIVE_PLAYER_KEY = "finkJourneyActivePlayer";
  var PROFILE_STATES_KEY = "finkJourneyProfileStates";
  var LEGACY_STATE_KEY = "finkJourneyState";
  var PROFILE_KEY = "finkPlayerProfiles";
  var ZONE_COUNT = 15;
  var BATTLES_PER_ZONE = 1;
  var JOURNEY_LEVELS = [
    {linkTarget: 4, difficulty: "easy"}, {linkTarget: 5, difficulty: "easy"}, {linkTarget: 6, difficulty: "easy"},
    {linkTarget: 4, difficulty: "medium"}, {linkTarget: 5, difficulty: "medium"}, {linkTarget: 6, difficulty: "medium"},
    {linkTarget: 4, difficulty: "hard"}, {linkTarget: 5, difficulty: "hard"}, {linkTarget: 6, difficulty: "hard"},
    {linkTarget: 4, difficulty: "very hard"}, {linkTarget: 5, difficulty: "very hard"}, {linkTarget: 6, difficulty: "very hard"},
    {linkTarget: 4, difficulty: "impossible"}, {linkTarget: 5, difficulty: "impossible"}, {linkTarget: 6, difficulty: "impossible"}
  ];

  function profileId(name) { return String(name || "").trim().toLowerCase(); }
  function number(value, fallback) { value = parseInt(value, 10); return isNaN(value) ? fallback : value; }
  function clamp(value, minimum, maximum) { return Math.max(minimum, Math.min(maximum, value)); }
  function parse(raw, fallback) {
    try {
      var value = JSON.parse(raw || "null");
      return value && typeof value === "object" ? value : fallback;
    } catch (error) { return fallback; }
  }
  function emptyState(playerName) {
    return {version: 3, playerName: playerName || "", realm: 1, zone: 0, battle: 0, totalVictories: 0, realmsCompleted: 0};
  }
  function normalizeState(value, playerName) {
    var state = emptyState(playerName || (value && value.playerName));
    if (!value || typeof value !== "object") return state;
    state.realm = Math.max(1, number(value.realm, 1));
    state.zone = clamp(number(value.zone, 0), 0, ZONE_COUNT - 1);
    state.battle = clamp(number(value.battle, 0), 0, BATTLES_PER_ZONE - 1);
    state.totalVictories = Math.max(0, number(value.totalVictories, 0));
    state.realmsCompleted = Math.max(0, number(value.realmsCompleted, 0));
    return state;
  }
  function stateFromVictories(victories, playerName) {
    victories = Math.max(0, number(victories, 0));
    var perRealm = ZONE_COUNT * BATTLES_PER_ZONE;
    return normalizeState({
      playerName: playerName || "",
      realm: Math.floor(victories / perRealm) + 1,
      zone: Math.floor((victories % perRealm) / BATTLES_PER_ZONE),
      battle: victories % BATTLES_PER_ZONE,
      totalVictories: victories,
      realmsCompleted: Math.floor(victories / perRealm)
    }, playerName);
  }
  function readFor(playerName, storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    var states = parse(storage && storage.getItem(PROFILE_STATES_KEY), {});
    var state = playerName && states[profileId(playerName)];
    var profiles = parse(storage && storage.getItem(PROFILE_KEY), {});
    var profile = playerName && profiles.players && profiles.players[profileId(playerName)];
    var keys = Math.max(0, number(profile && profile.tokens, 0));
    if (state) return {source: "profile-state", playerName: playerName, keys: keys, state: normalizeState(state, playerName)};
    var legacy = parse(storage && storage.getItem(LEGACY_STATE_KEY), null);
    // The legacy record is a single player's snapshot. Never let it seed a
    // different named hero during roster migration or hero switching.
    if (legacy && (!playerName || profileId(playerName) === profileId(legacy.playerName))) return {source: "legacy-state", playerName: playerName || legacy.playerName || "", keys: keys, state: normalizeState(legacy, playerName || legacy.playerName)};
    if (profile && number(profile.journeyWins, 0) > 0) return {source: "victory-count", playerName: playerName, keys: keys, state: stateFromVictories(profile.journeyWins, playerName)};
    return {source: "empty", playerName: playerName, keys: keys, state: emptyState(playerName)};
  }
  function read(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    return readFor(storage && storage.getItem(ACTIVE_PLAYER_KEY) || "", storage);
  }
  function battleSettings(snapshot) {
    var state = normalizeState(snapshot && snapshot.state, snapshot && snapshot.playerName);
    var level = JOURNEY_LEVELS[state.zone] || JOURNEY_LEVELS[0];
    return {
      mode: "continuous",
      linkTarget: level.linkTarget,
      difficulty: level.difficulty,
      blockerCount: Math.min(12, 1 + state.zone),
      playerName: snapshot && snapshot.playerName || state.playerName,
      rescueKeys: Math.max(0, number(snapshot && snapshot.keys, 0)),
      state: state
    };
  }

  return {
    ACTIVE_PLAYER_KEY: ACTIVE_PLAYER_KEY,
    PROFILE_STATES_KEY: PROFILE_STATES_KEY,
    LEGACY_STATE_KEY: LEGACY_STATE_KEY,
    PROFILE_KEY: PROFILE_KEY,
    read: read,
    readFor: readFor,
    emptyState: emptyState,
    battleSettings: battleSettings,
    JOURNEY_ZONE_COUNT: ZONE_COUNT,
    JOURNEY_BATTLES_PER_ZONE: BATTLES_PER_ZONE,
    JOURNEY_LEVELS: JOURNEY_LEVELS,
    normalizeState: normalizeState,
    stateFromVictories: stateFromVictories
  };
});
