/*
 * Versioned, non-destructive snapshot of legacy player data for the refactor.
 * It deliberately never writes finkPlayerProfiles or drawscores.  Gameplay
 * does not consume this snapshot until Firefox/Redmi migration review passes.
 */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkProfileKeyAdapter = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  var KEY = "fink.refactor.profile-key-adapter.v1";
  var LEGACY_PROFILE_KEY = "finkPlayerProfiles";
  var LEGACY_SCORE_KEY = "drawscores";
  function number(value) { value = Number(value); return isFinite(value) ? Math.max(0, value) : 0; }
  function parse(raw, fallback) { try { var value = JSON.parse(raw || "null"); return value && typeof value === "object" ? value : fallback; } catch (error) { return fallback; } }
  function profileId(name) { return String(name || "").trim().toLowerCase(); }
  function isHuman(name) { return !!profileId(name) && !/^computer(?:\s|$)/i.test(String(name || "")); }
  function snapshot(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    var profileData = parse(storage && storage.getItem(LEGACY_PROFILE_KEY), {});
    var scoreData = parse(storage && storage.getItem(LEGACY_SCORE_KEY), []);
    var players = profileData.players && typeof profileData.players === "object" ? profileData.players : {};
    var profiles = Object.keys(players).map(function(id) {
      var profile = players[id] || {}, name = String(profile.name || id).trim();
      if (!isHuman(name)) return null;
      return {id: profileId(name), name: name, keys: number(profile.tokens), wins: number(profile.wins), journeyWins: number(profile.journeyWins)};
    }).filter(Boolean).sort(function(first, second) { return first.name.localeCompare(second.name); });
    var scores = Array.isArray(scoreData) ? scoreData.map(function(row) {
      return {mode: String(row && row.mode || ""), name: String(row && row.name || ""), wins: number(row && row.win), score: number(row && row.score)};
    }).filter(function(row) { return isHuman(row.name); }) : [];
    return {version: 1, profiles: profiles, scores: scores};
  }
  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    function load() { return parse(storage && storage.getItem(KEY), null); }
    function capture() { var value = snapshot(storage); if (storage) try { storage.setItem(KEY, JSON.stringify(value)); } catch (error) {} return value; }
    return {load: load, capture: capture, snapshot: function() { return snapshot(storage); }};
  }
  return {KEY: KEY, LEGACY_PROFILE_KEY: LEGACY_PROFILE_KEY, LEGACY_SCORE_KEY: LEGACY_SCORE_KEY, snapshot: snapshot, create: create};
});
