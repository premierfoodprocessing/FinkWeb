/* Versioned per-hero daily check-in history for the active-hero rewards calendar. */
(function(root, factory) {
  var identity = root.FinkAnonymousIdentity ||
    (typeof require === "function" ? require("./anonymous-identity.js") : null);
  var api = factory(identity);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkDailyCheckinStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(identityApi) {
  "use strict";
  var KEY = "fink.refactor.daily-checkin.v2", VERSION = 1, KEEP_DAYS = 31;
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function object(value) { return !!value && typeof value === "object" && !Array.isArray(value); }
  function parseIdentity(storage, name) {
    if (!identityApi) throw new Error("anonymous-identity-unavailable");
    var current = identityApi.create({storage: storage}).forDisplayName(name);
    if (!identityApi.validPlayerId(current.playerId)) throw new Error("anonymous-player-id-invalid");
    return current;
  }
  function dayKey(value) {
    var date = value instanceof Date ? value : new Date(value || Date.now());
    if (isNaN(date.getTime())) date = new Date();
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }
  function shift(day, amount) {
    var parts = day.split("-").map(Number), date = new Date(parts[0], parts[1] - 1, parts[2]);
    date.setDate(date.getDate() + amount);
    return dayKey(date);
  }
  function create(storage, now) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    now = now || function() { return new Date(); };
    function read() {
      if (!storage) throw new Error("daily-checkin-storage-unavailable");
      var raw = storage.getItem(KEY);
      if (raw === null) return {version: VERSION, players: {}};
      var value;
      try { value = JSON.parse(raw); } catch (error) { throw new Error("daily-checkin-invalid-json"); }
      if (!object(value) || value.version !== VERSION || !object(value.players)) throw new Error("daily-checkin-invalid-shape");
      if (!identityApi || Object.keys(value.players).some(function(playerId) {
        var player = value.players[playerId];
        return !identityApi.validPlayerId(playerId) || !object(player) ||
          player.playerId !== playerId || typeof player.displayName !== "string" ||
          !Array.isArray(player.checkins) || player.checkins.some(function(day) {
            return typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day);
          });
      })) throw new Error("daily-checkin-invalid-shape");
      return value;
    }
    function write(value) {
      var serialized = JSON.stringify(value), failure = null;
      try { storage.setItem(KEY, serialized); } catch (error) { failure = error; }
      if (storage.getItem(KEY) !== serialized) {
        var error = new Error("daily-checkin-write-failed"); error.cause = failure; throw error;
      }
      return value;
    }
    function record(name, date) {
      var identity = parseIdentity(storage, name), state = read(), player = state.players[identity.playerId];
      if (!player) player = state.players[identity.playerId] = {playerId: identity.playerId, displayName: identity.displayName, checkins: []};
      player.displayName = identity.displayName;
      if (!Array.isArray(player.checkins) || player.checkins.some(function(day) { return typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day); }))
        throw new Error("daily-checkin-invalid-player-record");
      if (date && player.checkins.indexOf(date) < 0) player.checkins.push(date);
      player.checkins = player.checkins.slice(-KEEP_DAYS);
      write(state);
      return copy(player);
    }
    function hasClaimed(name, date) {
      var identity = parseIdentity(storage, name), player = read().players[identity.playerId], target = date || dayKey(now());
      return !!(player && Array.isArray(player.checkins) && player.checkins.indexOf(target) >= 0);
    }
    function claim(name, date) {
      var target = date || dayKey(now());
      if (hasClaimed(name, target)) return {claimed: false, date: target, hero: record(name)};
      return {claimed: true, date: target, hero: record(name, target)};
    }
    function calendar(name, date) {
      var identity = parseIdentity(storage, name), target = date || dayKey(now()), player = read().players[identity.playerId], dates = player && Array.isArray(player.checkins) ? player.checkins : [], days = [];
      for (var offset = -6; offset <= 0; offset++) {
        var current = shift(target, offset);
        days.push({date: current, checked: dates.indexOf(current) >= 0, today: current === target});
      }
      return {version: VERSION, playerId: identity.playerId, name: player && player.displayName || identity.displayName, today: target, lastCheckin: dates.length ? dates[dates.length - 1] : null, days: days};
    }
    return {read: read, hasClaimed: hasClaimed, claim: claim, calendar: calendar};
  }
  return {KEY: KEY, VERSION: VERSION, dayKey: dayKey, create: create};
});
