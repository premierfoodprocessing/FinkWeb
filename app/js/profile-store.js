/* Refactor-only player slots. This never reads or writes the legacy profiles. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkProfileStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  var KEY = "fink.refactor.profile-store.v1";
  function defaults() { return {version: 1, slots: {red: {name: "Player 1", keys: 0, named: false}, yellow: {name: "Player 2", keys: 0, named: false}}, people: {}}; }
  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    function load() { try { var value = storage && JSON.parse(storage.getItem(KEY) || "null"); if (!value || value.version !== 1 || !value.slots || !value.slots.red || !value.slots.yellow) return defaults(); value.people = value.people || {}; return value; } catch (error) { return defaults(); } }
    function save(value) { if (storage) try { storage.setItem(KEY, JSON.stringify(value)); } catch (error) {} return value; }
    return {load: load, save: save};
  }
  return {KEY: KEY, create: create, defaults: defaults};
});
