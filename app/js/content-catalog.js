/* Optional post-Journey-battle avatar video catalog.
 * These videos are optional: missing videos are skipped and gameplay continues.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkContentCatalog = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var HEROES = [
    { heroKey: "hero-01", appearanceId: "hero-01-blue", name: "Hero 01 Blue", collectionId: "hero-01-blue" },
    { heroKey: "hero-02", appearanceId: "hero-02-green", name: "Hero 02 Green", collectionId: "hero-02-green" },
    { heroKey: "hero-03", appearanceId: "hero-03-turquoise", name: "Hero 03 Turquoise", collectionId: "hero-03-turquoise" },
    { heroKey: "hero-04", appearanceId: "hero-04-red", name: "Hero 04 Red", collectionId: "hero-04-red" },
    { heroKey: "hero-05", appearanceId: "hero-05-redbeard", name: "Hero 05 Redbeard", collectionId: "hero-05-redbeard" }
  ];

  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function listHeroes() { return HEROES.map(copy); }
  function byId(id) {
    for (var i = 0; i < HEROES.length; i++) {
      if (HEROES[i].appearanceId === id || HEROES[i].heroKey === id || HEROES[i].collectionId === id) return copy(HEROES[i]);
    }
    return null;
  }
  function collectionIdForHero(id) { var h = byId(id); return h ? h.collectionId : ""; }
  function logicalPathFromId(id) {
    var s = String(id || "");
    if (s.indexOf("battle-video:") !== 0) return "";
    return s.slice("battle-video:".length);
  }
  function idFromLogicalPath(logicalPath) {
    logicalPath = String(logicalPath || "");
    if (!logicalPath) return "";
    return "battle-video:" + logicalPath;
  }
  function isKnownCollectionId(id) { return !!byId(id); }

  return {
    heroes: listHeroes,
    heroById: byId,
    collectionIdForHero: collectionIdForHero,
    isKnownCollectionId: isKnownCollectionId,
    logicalPathFromId: logicalPathFromId,
    idFromLogicalPath: idFromLogicalPath
  };
});
