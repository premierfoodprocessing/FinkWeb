/* Versioned browser storage for refactored saved matches only. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkMatchStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  var KEY = "fink.refactor.match-store.v1";
  function empty() { return {version: 1, savedMatches: {}}; }
  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    function load() {
      if (!storage) return empty();
      try {
        var value = JSON.parse(storage.getItem(KEY) || "null");
        return value && value.version === 1 && value.savedMatches && typeof value.savedMatches === "object" ? value : empty();
      } catch (error) { return empty(); }
    }
    function save(savedMatches) {
      var value = {version: 1, savedMatches: savedMatches || {}};
      if (storage) try { storage.setItem(KEY, JSON.stringify(value)); } catch (error) { /* preview remains playable without storage */ }
      return value;
    }
    return {load: load, save: save};
  }
  return {KEY: KEY, create: create};
});
