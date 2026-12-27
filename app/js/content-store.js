/* Persistent state for optional downloadable avatar videos.
 * Missing items are normal; gameplay must not depend on them.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkContentStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var KEY = "fink.content.state.v2";
  var OLD_KEY = "fink.content.state.v1";

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
    function empty() {
    return {
      version: 3,
      // Persisted random starter hero collection (appearanceId). Never re-randomized.
      assignedCollectionId: "",
      // Per-asset install records keyed by asset id.
      installed: {},
      // Per-asset partial downloads keyed by asset id.
      partial: {},
      // Collection records keyed by collection id.
      collections: {},
      // User preferences.
      preferences: {
        autoUpdate: true,
        wifiOnly: false,
        notifications: false,
        reminders: "off"
      },
      lastManifestCheckAt: "",
      manifest: null
    };
  }
  function parse(raw) {
    try {
      var v = JSON.parse(raw || "null");
      if (!v || typeof v !== "object") return empty();
      // v1 was wrong scope (hero-package starter semantics) - discard.
      // v2 had per-video state but no collection assignment/preferences model - migrate.
      if (v.version !== 2 && v.version !== 3) return empty();
      var out = empty();
      out.assignedCollectionId = typeof v.assignedCollectionId === "string" ? v.assignedCollectionId : "";
      out.installed = v.installed && typeof v.installed === "object" ? v.installed : {};
      out.partial = v.partial && typeof v.partial === "object" ? v.partial : {};
      out.collections = v.collections && typeof v.collections === "object" ? v.collections : {};
      var prefs = v.preferences && typeof v.preferences === "object" ? v.preferences : {};
      out.preferences.autoUpdate = prefs.autoUpdate !== false;
      out.preferences.wifiOnly = !!prefs.wifiOnly;
      out.preferences.notifications = !!prefs.notifications;
      out.preferences.reminders = (prefs.reminders === "on" || v.reminders === "on") ? "on" : "off";
      out.lastManifestCheckAt = typeof v.lastManifestCheckAt === "string" ? v.lastManifestCheckAt : "";
      if ("manifest" in v) out.manifest = v.manifest;
      return out;
    } catch (e) { return empty(); }
  }

  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    function load() {
      // If a wrong-scope v1 state exists, ignore it (do not migrate semantics).
      return parse(storage && storage.getItem(KEY));
    }
    function save(state) {
      if (!storage) throw new Error("content-state-storage-unavailable");
      var serialized = JSON.stringify(state);
      storage.setItem(KEY, serialized);
      var readBack = storage.getItem(KEY);
      if (readBack !== serialized) throw new Error("content-state-write-failed");
      return state;
    }
    function update(fn) { var state = load(); var next = fn(clone(state)) || state; return save(next); }

    function getInstalled(id) { var s = load(); return s.installed[id] ? clone(s.installed[id]) : null; }
    function isInstalled(id) { var rec = getInstalled(id); return !!(rec && rec.status === "installed"); }
    function markPartial(id, record) { return update(function (s) { s.partial[id] = record; return s; }); }
    function clearPartial(id) { return update(function (s) { delete s.partial[id]; return s; }); }
    function markInstalled(id, record) { return update(function (s) { s.installed[id] = record; delete s.partial[id]; return s; }); }
    function removeInstalled(id) { return update(function (s) { delete s.installed[id]; delete s.partial[id]; return s; }); }

    function getReminders() { return load().preferences.reminders === "on" ? "on" : "off"; }
    function setReminders(value) { return update(function (s) { s.preferences.reminders = value === "on" ? "on" : "off"; return s; }); }

    function getPreferences() { return clone(load().preferences); }
    function setPreference(name, value) {
      return update(function (s) {
        if (!(name in s.preferences)) return s;
        if (name === "reminders") s.preferences.reminders = value === "on" ? "on" : "off";
        else s.preferences[name] = !!value;
        return s;
      });
    }

    function getAssignedCollectionId() { return load().assignedCollectionId || ""; }
    function setAssignedCollectionId(id) {
      return update(function (s) { if (!s.assignedCollectionId) s.assignedCollectionId = String(id || ""); return s; });
    }

    function getCollectionRecord(id) { var s = load(); return s.collections[id] ? clone(s.collections[id]) : null; }
    function setCollectionRecord(id, record) { return update(function (s) { s.collections[id] = record; return s; }); }
    function removeCollectionRecord(id) { return update(function (s) { delete s.collections[id]; return s; }); }

    function getLastManifestCheckAt() { return load().lastManifestCheckAt || ""; }
    function setLastManifestCheckAt(value) { return update(function (s) { s.lastManifestCheckAt = String(value || ""); return s; }); }

    function setManifest(manifest) { return update(function (s) { s.manifest = manifest; return s; }); }
    function getManifest() { var s = load(); return s.manifest ? clone(s.manifest) : null; }

    return {
      load: load, save: save, update: update,
      getInstalled: getInstalled, isInstalled: isInstalled,
      markPartial: markPartial, clearPartial: clearPartial,
      markInstalled: markInstalled, removeInstalled: removeInstalled,
      getReminders: getReminders, setReminders: setReminders,
      getPreferences: getPreferences, setPreference: setPreference,
      getAssignedCollectionId: getAssignedCollectionId, setAssignedCollectionId: setAssignedCollectionId,
      getCollectionRecord: getCollectionRecord, setCollectionRecord: setCollectionRecord, removeCollectionRecord: removeCollectionRecord,
      getLastManifestCheckAt: getLastManifestCheckAt, setLastManifestCheckAt: setLastManifestCheckAt,
      setManifest: setManifest, getManifest: getManifest,
      KEY: KEY, OLD_KEY: OLD_KEY
    };
  }
  return { create: create, KEY: KEY };
});
