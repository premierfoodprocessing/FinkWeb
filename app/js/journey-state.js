var JOURNEY_STATE_KEY = "finkJourneyState";
var JOURNEY_PROFILE_STATES_KEY = "finkJourneyProfileStates";
var JOURNEY_ACTIVE_PLAYER_KEY = "finkJourneyActivePlayer";
var JOURNEY_ZONE_COUNT = 10;
var JOURNEY_BATTLES_PER_ZONE = 24;

function journeyProfileId(name) {
  return String(name || "").trim().toLowerCase();
}

function eligibleJourneyPlayerName() {
  var first = localStorage.getItem("player1");
  var second = localStorage.getItem("player2");
  var firstHuman = first && first != "player1" && first != "computer1";
  var secondHuman = second && second != "player2" && second != "computer2";
  var candidate = firstHuman && second == "computer2" ? first : secondHuman && first == "computer1" ? second : null;
  if (!candidate) return null;
  try {
    var profiles = JSON.parse(localStorage.getItem("finkPlayerProfiles") || "{}");
    if (!profiles.players || !profiles.players[journeyProfileId(candidate)]) return null;
  } catch (error) { return null; }
  return candidate;
}

function activeJourneyPlayerName() {
  return eligibleJourneyPlayerName() || localStorage.getItem(JOURNEY_ACTIVE_PLAYER_KEY) || null;
}

function defaultJourneyState(playerName) {
  return {version: 3, playerName: playerName || "", realm: 1, zone: 0, battle: 0, totalVictories: 0, realmsCompleted: 0};
}

function normalizeJourneyState(state, playerName) {
  var normalized = defaultJourneyState(playerName || (state && state.playerName));
  if (!state || typeof state != "object") return normalized;
  normalized.realm = Math.max(1, parseInt(state.realm, 10) || 1);
  normalized.zone = Math.max(0, Math.min(JOURNEY_ZONE_COUNT - 1, parseInt(state.zone, 10) || 0));
  normalized.battle = Math.max(0, Math.min(JOURNEY_BATTLES_PER_ZONE - 1, parseInt(state.battle, 10) || 0));
  normalized.totalVictories = Math.max(0, parseInt(state.totalVictories, 10) || 0);
  normalized.realmsCompleted = Math.max(0, parseInt(state.realmsCompleted, 10) || 0);
  return normalized;
}

function readJourneyProfileStates() {
  try {
    var stored = JSON.parse(localStorage.getItem(JOURNEY_PROFILE_STATES_KEY) || "{}");
    return stored && typeof stored == "object" ? stored : {};
  } catch (error) { return {}; }
}

// A player's lifetime journeyWins count (in finkPlayerProfiles) is always
// incremented in lockstep with this per-player position record on every
// recorded Journey win (see recordJourneyVictory() in play.js, which pairs
// addNewPlayer()/recordProfileResult() with advanceJourneyState() under the
// same winnerRecorded guard). That makes it a reliable source to rebuild a
// position record from if the record itself is ever lost. journey.html does
// not load play.js, so this reads finkPlayerProfiles directly rather than
// depending on play.js's profile helpers.
function journeyWinsForPlayer(name) {
  try {
    var profiles = JSON.parse(localStorage.getItem("finkPlayerProfiles") || "{}");
    var profile = profiles && profiles.players && profiles.players[journeyProfileId(name)];
    return profile ? Math.max(0, parseInt(profile.journeyWins, 10) || 0) : null;
  } catch (error) { return null; }
}

function journeyStateFromVictoryCount(totalVictories, playerName) {
  var perRealm = JOURNEY_ZONE_COUNT * JOURNEY_BATTLES_PER_ZONE;
  var victories = Math.max(0, parseInt(totalVictories, 10) || 0);
  var realmsCompleted = Math.floor(victories / perRealm);
  var remainder = victories % perRealm;
  return {
    version: 3,
    playerName: playerName || "",
    realm: realmsCompleted + 1,
    zone: Math.floor(remainder / JOURNEY_BATTLES_PER_ZONE),
    battle: remainder % JOURNEY_BATTLES_PER_ZONE,
    totalVictories: victories,
    realmsCompleted: realmsCompleted
  };
}

function readJourneyState(playerName) {
  var owner = playerName || activeJourneyPlayerName();
  if (!owner) return defaultJourneyState();
  localStorage.setItem(JOURNEY_ACTIVE_PLAYER_KEY, owner);
  var states = readJourneyProfileStates();
  var id = journeyProfileId(owner);
  if (states[id]) return normalizeJourneyState(states[id], owner);
  var recoveredWins = journeyWinsForPlayer(owner);
  if (recoveredWins != null && recoveredWins > 0) {
    return writeJourneyState(journeyStateFromVictoryCount(recoveredWins, owner), owner);
  }
  var legacy = null;
  try { legacy = JSON.parse(localStorage.getItem(JOURNEY_STATE_KEY) || "null"); }
  catch (error) { legacy = null; }
  var migrated = normalizeJourneyState(legacy, owner);
  if (!legacy) {
    var legacyZone = Math.max(0, Math.min(5, parseInt(localStorage.getItem("finkJourneyProgress"), 10) || 0));
    migrated.zone = legacyZone;
    migrated.totalVictories = legacyZone * 5;
  }
  return writeJourneyState(migrated, owner);
}

function writeJourneyState(state, playerName) {
  var owner = playerName || state.playerName || activeJourneyPlayerName();
  var normalized = normalizeJourneyState(state, owner);
  if (!owner) return normalized;
  var states = readJourneyProfileStates();
  states[journeyProfileId(owner)] = normalized;
  localStorage.setItem(JOURNEY_PROFILE_STATES_KEY, JSON.stringify(states));
  localStorage.setItem(JOURNEY_ACTIVE_PLAYER_KEY, owner);
  return normalized;
}

function nextJourneyState(state) {
  var next = normalizeJourneyState(state, state && state.playerName);
  next.totalVictories++;
  next.battle++;
  if (next.battle >= JOURNEY_BATTLES_PER_ZONE) { next.battle = 0; next.zone++; }
  if (next.zone >= JOURNEY_ZONE_COUNT) { next.zone = 0; next.realm++; next.realmsCompleted++; }
  return next;
}

function advanceJourneyState(playerName) {
  var current = readJourneyState(playerName);
  return writeJourneyState(nextJourneyState(current), playerName || current.playerName);
}

function journeyBattleSettings(state) {
  var battle = normalizeJourneyState(state).battle;
  var linkTarget = battle < 8 ? "4" : battle < 16 ? "5" : "6";
  var difficultyIndex = Math.floor((battle % 8) / 2);
  return {links: linkTarget, difficulty: ["easy", "medium", "hard", "very hard"][difficultyIndex]};
}

function journeyObstacleCount(state) {
  var current = normalizeJourneyState(state);
  return Math.min(24, 1 + current.zone + current.battle + current.realm - 1);
}
