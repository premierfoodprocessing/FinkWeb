/* Versioned refactor Journey hero roster. All heroes share the default map. */
(function(root, factory) {
  var api = factory(root.FinkJourneyStore || (typeof require === "function" ? require("./journey-store.js") : null), root.FinkKeyBalanceStore || (typeof require === "function" ? require("./key-balance-store.js") : null));
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkHeroStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(journey, keyBalanceApi) {
  "use strict";
  var KEY = "fink.refactor.hero-roster.v1";
  var RENAME_KEY = "fink.refactor.hero-rename.v1";
  function id(name) { return String(name || "").trim().toLowerCase(); }
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function parse(raw, fallback) { try { var value = JSON.parse(raw || "null"); return value && typeof value === "object" ? value : fallback; } catch (error) { return fallback; } }
  function validName(name) { return !!String(name || "").trim() && !/^player\s*[12]$/i.test(String(name).trim()) && !/^computer(?:\s|$)/i.test(String(name).trim()); }
  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    function raw(key) { return storage && storage.getItem(key); }
    function write(key, value) { if (storage) try { storage.setItem(key, value); } catch (error) {} }
    function remove(key) { if (storage) try { if (storage.removeItem) storage.removeItem(key); else storage.setItem(key, ""); } catch (error) {} }
    function nameIs(value, oldId) { return id(value) === oldId; }
    function renameMatch(match, oldId, newName) {
      if (!match || !match.config || !match.config.players) return;
      ["red", "yellow"].forEach(function(side) { var player = match.config.players[side]; if (player && nameIs(player.name, oldId)) player.name = newName; });
    }
    function applyPendingRename() {
      var pending = parse(raw(RENAME_KEY), null);
      if (!pending || pending.version !== 1 || !Array.isArray(pending.updates)) return;
      pending.updates.forEach(function(update) { if (update && update.key && typeof update.value === "string") write(update.key, update.value); });
      remove(RENAME_KEY);
    }
    applyPendingRename();
    function save(value) { if (storage) try { storage.setItem(KEY, JSON.stringify(value)); } catch (error) {} return value; }
    // Wallet changes are canonical, so operations that depend on them use a
    // verified roster write and surface failure instead of returning success.
    function saveChecked(value) {
      if (!storage) throw new Error("hero-roster-storage-unavailable");
      var serialized = JSON.stringify(value), writeError = null;
      try { storage.setItem(KEY, serialized); } catch (error) { writeError = error; }
      var saved;
      try { saved = storage.getItem(KEY); } catch (error) { throw new Error("hero-roster-write-readback-failed"); }
      if (saved !== serialized) { var failure = new Error("hero-roster-write-failed"); failure.cause = writeError; throw failure; }
      return value;
    }
    function profileNames() {
      var names = {}, legacy = parse(storage && storage.getItem("finkPlayerProfiles"), {}).players || {}, refactor = parse(storage && storage.getItem("fink.refactor.profile-store.v1"), {}).people || {};
      Object.keys(legacy).forEach(function(key) { var name = legacy[key] && legacy[key].name; if (validName(name)) names[String(name).trim()] = true; });
      Object.keys(refactor).forEach(function(key) { var name = refactor[key] && refactor[key].name; if (validName(name)) names[String(name).trim()] = true; });
      return Object.keys(names);
    }
    function makeHero(name) {
      var snapshot = journey.readFor(name, storage), keys = keyBalanceApi ? (typeof keyBalanceApi.create(storage).available === "function" ? keyBalanceApi.create(storage).available(name) : keyBalanceApi.create(storage).reconcile(name, snapshot.keys)) : Number(snapshot.keys || 0);
      return {id: id(name), name: String(name).trim(), worldId: "default", appearanceId: "hero-01-blue", state: copy(snapshot.state), rescueKeys: keys};
    }
    function syncRegisteredPlayers(roster) {
      var changed = false;
      var retired = {};
      (Array.isArray(roster.retiredLegacyProfileIds) ? roster.retiredLegacyProfileIds : []).forEach(function(profileId) {
        if (typeof profileId === "string") retired[profileId] = true;
      });
      profileNames().forEach(function(name) {
        if (roster.heroes[id(name)] || retired[id(name)]) return;
        roster.heroes[id(name)] = makeHero(name);
        changed = true;
      });
      return changed ? saveChecked(roster) : roster;
    }
    function settlePendingWelcomeRewards(roster) {
      if (!keyBalanceApi) return roster;
      var wallet = keyBalanceApi.create(storage), changed = false;
      Object.keys(roster.heroes).forEach(function(heroId) {
        var hero = roster.heroes[heroId];
        if (!hero || hero.welcomeRewardPending !== true) return;
        var identity = wallet.playerIdentity(hero.name);
        if (hero.welcomeRewardPlayerId !== identity.playerId) {
          var identityError = new Error("journey-welcome-identity-mismatch");
          identityError.code = "journey-welcome-identity-mismatch";
          throw identityError;
        }
        var reference = "journey-welcome:" + identity.playerId;
        var reward = wallet.applyReward(hero.name, 5, reference, "journey-welcome");
        if (!reward || !reward.ok) {
          var rewardError = new Error(reward && reward.reason || "journey-welcome-reward-failed");
          rewardError.code = reward && reward.reason || "journey-welcome-reward-failed";
          throw rewardError;
        }
        hero.rescueKeys = reward.balance;
        delete hero.welcomeRewardPending;
        delete hero.welcomeRewardPlayerId;
        changed = true;
      });
      return changed ? saveChecked(roster) : roster;
    }
    function normalizeAppearance(hero) {
      if (hero && typeof hero === "object" && !hero.appearanceId) hero.appearanceId = "hero-01-blue";
      return hero;
    }
    function load() {
      var value = parse(storage && storage.getItem(KEY), null);
      if (value && value.version === 1 && value.heroes && typeof value.heroes === "object" && value.activeId && value.heroes[value.activeId]) { Object.keys(value.heroes).forEach(function(key) { normalizeAppearance(value.heroes[key]); }); return settlePendingWelcomeRewards(syncRegisteredPlayers(value)); }
      var activeName = storage && storage.getItem("finkJourneyActivePlayer") || "", names = profileNames();
      if (validName(activeName)) {
        var existingActive = names.filter(function(name) { return id(name) === id(activeName); })[0];
        names = [existingActive || activeName].concat(names.filter(function(name) { return id(name) !== id(activeName); }));
      }
      if (!names.length) names.push(activeName && validName(activeName) ? activeName : "Journey Hero");
      var roster = {version: 1, activeId: id(names[0]), heroes: {}};
      names.forEach(function(name) { roster.heroes[id(name)] = makeHero(name); });
      return settlePendingWelcomeRewards(syncRegisteredPlayers(roster));
    }
    function list() { var value = load(); return Object.keys(value.heroes).map(function(key) { return value.heroes[key]; }).sort(function(a, b) { return a.name.localeCompare(b.name); }); }
    function active() { var value = load(); return value.heroes[value.activeId] || null; }
    function count() { return list().length; }
    function select(name) { var value = load(), hero = value.heroes[id(name)]; if (!hero) return null; value.activeId = hero.id; save(value); return copy(hero); }
    function selectAppearance(name, appearanceId) { var value = load(), hero = value.heroes[id(name)], allowed = ["hero-01-blue", "hero-02-green", "hero-03-turquoise", "hero-04-red", "hero-05-redbeard"]; if (!hero || allowed.indexOf(appearanceId) < 0) return null; hero.appearanceId = appearanceId; save(value); return copy(hero); }
    function createHero(name) {
      name = String(name || "").trim();
      if (!validName(name)) return null;
      var value = load(), existing = value.heroes[id(name)];
      if (existing) { value.activeId = existing.id; saveChecked(value); return copy(existing); }
      var wallet = keyBalanceApi && keyBalanceApi.create(storage);
      var playerIdentity = wallet && wallet.playerIdentity(name);
      var initialKeys = wallet ? (typeof wallet.available === "function" ? wallet.available(name) : wallet.reconcile(name)) : 0;
      var hero = {id: id(name), name: name, worldId: "default", appearanceId: "hero-01-blue",
        state: journey.emptyState(name), rescueKeys: initialKeys};
      if (playerIdentity) {
        // Persist explicit new-hero eligibility before the separately journaled
        // wallet reward so a crash between writes can safely resume the claim.
        hero.welcomeRewardPending = true;
        hero.welcomeRewardPlayerId = playerIdentity.playerId;
      }
      value.heroes[hero.id] = hero;
      if (Array.isArray(value.retiredLegacyProfileIds)) {
        value.retiredLegacyProfileIds = value.retiredLegacyProfileIds.filter(function(profileId) {
          return profileId !== hero.id;
        });
      }
      value.activeId = hero.id;
      saveChecked(value);
      settlePendingWelcomeRewards(value);
      return copy(value.heroes[hero.id]);
    }
    function readActive() {
      var selected = active();
      if (!selected) throw new Error("active-journey-player-unavailable");
      var hero = copy(selected);
      // The canonical wallet is the authority for a Rescue Key balance. The
      // roster keeps its own snapshot for the Journey identity, so a wallet
      // transaction made outside a Journey save (a Classic rescue spend, a
      // daily check-in, a realm reward recorded elsewhere) would otherwise
      // leave the displayed key count stale.
      //
      // This is a display-only read: the canonical balance is published for
      // the caller, the stored roster is not rewritten here, and a stale
      // progress snapshot still cannot move the wallet. An unreadable wallet
      // keeps the stored snapshot, exactly as before, and the wallet failure
      // is surfaced by the views that read the wallet directly.
      if (keyBalanceApi && hero && hero.name) {
        try {
          var storeApi = keyBalanceApi.create(storage);
          var canonical = Number(typeof storeApi.available === "function" ? storeApi.available(hero.name) : storeApi.reconcile(hero.name));
          if (isFinite(canonical)) hero.rescueKeys = Math.max(0, Math.floor(canonical));
        } catch (error) { /* keep the stored snapshot when the wallet cannot be read safely */ }
      }
      hero.playerName = hero.name;
      hero.keys = hero.rescueKeys;
      return hero;
    }
    function saveProgress(state, rescueKeys, playerName) { var value = load(), targetId = id(playerName || state && state.playerName || value.activeId), hero = value.heroes[targetId]; if (!hero) return null; var requestedKeys = Math.max(0, Number(rescueKeys) || 0); if (keyBalanceApi) requestedKeys = keyBalanceApi.create(storage).set(hero.name, requestedKeys); hero.state = copy(state); hero.state.playerName = hero.name; hero.rescueKeys = requestedKeys; saveChecked(value); return copy(hero); }
    function removeHero(name) {
      var targetId = id(name), value = load(), hero = value.heroes[targetId];
      if (!hero) return false;
      delete value.heroes[targetId];
      if (!Array.isArray(value.retiredLegacyProfileIds)) value.retiredLegacyProfileIds = [];
      if (value.retiredLegacyProfileIds.indexOf(targetId) < 0) value.retiredLegacyProfileIds.push(targetId);
      var remaining = Object.keys(value.heroes);
      if (!remaining.length) { var replacement = makeHero("Journey Hero"); value.heroes[replacement.id] = replacement; remaining = [replacement.id]; }
      if (value.activeId === targetId) value.activeId = remaining[0];
      save(value);
      function removeEntry(key, collection) {
        var record = parse(raw(key), null);
        if (!record || !record[collection]) return;
        Object.keys(record[collection]).forEach(function(entryId) { var entry = record[collection][entryId]; if (entryId === targetId || nameIs(entry && entry.name, targetId) || nameIs(entry && entry.playerName, targetId)) delete record[collection][entryId]; });
        write(key, JSON.stringify(record));
      }
      removeEntry("fink.refactor.journey-run.v1", "runs");
      removeEntry("fink.refactor.journey-battle.v1", "battles");
      ["fink.refactor.scoreboard.v1", "drawscores"].forEach(function(key) { var rows = parse(raw(key), null); if (Array.isArray(rows)) write(key, JSON.stringify(rows.filter(function(row) { return !nameIs(row && row.name, targetId); }))); });
      var states = parse(raw("finkJourneyProfileStates"), null);
      if (states) { Object.keys(states).forEach(function(entryId) { if (entryId === targetId || nameIs(states[entryId] && states[entryId].playerName, targetId)) delete states[entryId]; }); write("finkJourneyProfileStates", JSON.stringify(states)); }
      var introductions = parse(raw("finkJourneyIntroductionsSeen"), null);
      if (introductions) { Object.keys(introductions).forEach(function(entryId) { if (entryId === targetId) delete introductions[entryId]; }); write("finkJourneyIntroductionsSeen", JSON.stringify(introductions)); }
      if (nameIs(raw("finkJourneyActivePlayer"), targetId)) write("finkJourneyActivePlayer", value.heroes[value.activeId].name);
      return true;
    }
    function renameHero(oldName, newName) {
      oldName = String(oldName || "").trim(); newName = String(newName || "").trim();
      var oldId = id(oldName), newId = id(newName), roster = load(), hero = roster.heroes[oldId];
      if (!hero) return {ok: false, reason: "not-found"};
      if (!validName(newName)) return {ok: false, reason: "invalid-name"};
      if (oldId !== newId && (roster.heroes[newId] || profileNames().some(function(name) { return id(name) === newId; }))) return {ok: false, reason: "name-taken"};
      // Name-keyed wallet entries are historical evidence, not ownership proof.
      // Keep them byte-for-byte intact; only update metadata on the stable-ID wallet.
      if (keyBalanceApi) keyBalanceApi.create(storage).setDisplayName(newName);
      var updates = [];
      function changed(key, value) { updates.push({key: key, value: JSON.stringify(value)}); }
      function moveRecord(record, field) {
        if (!record || !record[field] || typeof record[field] !== "object") return;
        var entries = record[field], sourceKey = Object.keys(entries).filter(function(key) { return id(key) === oldId || nameIs(entries[key] && entries[key].name, oldId); })[0], entry = entries[sourceKey];
        if (!entry) return;
        delete entries[sourceKey]; entries[newId] = entry;
      }
      // The roster is authoritative for the editable Journey identity.
      delete roster.heroes[oldId]; roster.heroes[newId] = hero; hero.id = newId; hero.name = newName;
      if (hero.state) hero.state.playerName = newName;
      if (roster.activeId === oldId) roster.activeId = newId;
      changed(KEY, roster);
      var legacyProfiles = parse(raw("finkPlayerProfiles"), null);
      if (legacyProfiles && legacyProfiles.players) { moveRecord(legacyProfiles, "players"); if (legacyProfiles.players[newId]) legacyProfiles.players[newId].name = newName; changed("finkPlayerProfiles", legacyProfiles); }
      var profiles = parse(raw("fink.refactor.profile-store.v1"), null);
      if (profiles) {
        if (profiles.people) { moveRecord(profiles, "people"); if (profiles.people[newId]) profiles.people[newId].name = newName; }
        if (profiles.slots) Object.keys(profiles.slots).forEach(function(side) { if (profiles.slots[side] && nameIs(profiles.slots[side].name, oldId)) profiles.slots[side].name = newName; });
        changed("fink.refactor.profile-store.v1", profiles);
      }
      var runs = parse(raw("fink.refactor.journey-run.v1"), null);
      if (runs && runs.runs) { moveRecord(runs, "runs"); var run = runs.runs[newId]; if (run) { run.playerName = newName; if (run.base) run.base.playerName = newName; if (run.state) run.state.playerName = newName; } changed("fink.refactor.journey-run.v1", runs); }
      var battles = parse(raw("fink.refactor.journey-battle.v1"), null);
      if (battles && battles.battles) { moveRecord(battles, "battles"); var battle = battles.battles[newId]; if (battle) { battle.playerName = newName; renameMatch(battle.match, oldId, newName); } changed("fink.refactor.journey-battle.v1", battles); }
      var saved = parse(raw("fink.refactor.match-store.v1"), null);
      if (saved && saved.savedMatches) { Object.keys(saved.savedMatches).forEach(function(key) { renameMatch(saved.savedMatches[key], oldId, newName); }); changed("fink.refactor.match-store.v1", saved); }
      ["fink.refactor.scoreboard.v1", "drawscores"].forEach(function(key) { var rows = parse(raw(key), null); if (Array.isArray(rows)) { rows.forEach(function(row) { if (row && nameIs(row.name, oldId)) row.name = newName; }); changed(key, rows); } });
      var states = parse(raw("finkJourneyProfileStates"), null);
      if (states) { moveRecord({items: states}, "items"); if (states[newId]) states[newId].playerName = newName; changed("finkJourneyProfileStates", states); }
      var legacyState = parse(raw("finkJourneyState"), null);
      if (legacyState && nameIs(legacyState.playerName, oldId)) { legacyState.playerName = newName; changed("finkJourneyState", legacyState); }
      var introductions = parse(raw("finkJourneyIntroductionsSeen"), null);
      if (introductions && introductions[oldId] !== undefined) { introductions[newId] = introductions[oldId]; delete introductions[oldId]; changed("finkJourneyIntroductionsSeen", introductions); }
      if (nameIs(raw("finkJourneyActivePlayer"), oldId)) updates.push({key: "finkJourneyActivePlayer", value: newName});
      ["player1", "player2"].forEach(function(key) { if (nameIs(raw(key), oldId)) updates.push({key: key, value: newName}); });
      // Persist the full prepared update set first; a later page load completes it if interrupted.
      write(RENAME_KEY, JSON.stringify({version: 1, updates: updates}));
      applyPendingRename();
      return {ok: true, hero: copy(hero)};
    }
    return {load: load, list: list, active: active, count: count, select: select, selectAppearance: selectAppearance, createHero: createHero, removeHero: removeHero, renameHero: renameHero, readActive: readActive, saveProgress: saveProgress};
  }
  return {KEY: KEY, RENAME_KEY: RENAME_KEY, create: create, id: id, validName: validName};
});
