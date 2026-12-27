/* Journey battle media and visual-hero catalogue. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkJourneyMedia = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  var appearances = [
    {id: "hero-01-blue", name: "Hero 01 Blue"},
    {id: "hero-02-green", name: "Hero 02 Green"},
    {id: "hero-03-turquoise", name: "Hero 03 Turquoise"},
    {id: "hero-04-red", name: "Hero 04 Red"},
    {id: "hero-05-redbeard", name: "Hero 05 Redbeard"}
  ];
  var monsters = ["fire-imp", "ice-dragon", "forest-demon", "stone-brute", "spectral-flame", "swamp-reaper", "volcanic-colossus", "spider-demon", "crystal-serpent", "armoured-knight"];
  var flank = ["left", "left", "left", "left", "left", "right", "right", "right", "right", "right"];
  function listAppearances() { return appearances.map(function(item) { return {id: item.id, name: item.name}; }); }
  function appearance(id) { return appearances.filter(function(item) { return item.id === id; })[0] || appearances[0]; }
  function monsterId(zone) { return monsters[Math.max(0, Math.min(monsters.length - 1, Number(zone) || 0))]; }
  function battleMedia(hero, zone, battle) {
    var chosen = appearance(hero && hero.appearanceId).id;
    var monster = monsterId(zone), direction = flank[Math.max(0, Math.min(flank.length - 1, Number(zone) || 0))];
    var finalBattle = Number(battle) === 23;
    return {
      heroId: chosen,
      monsterId: monster,
      flank: direction,
      final: finalBattle,
      repeat: "/videos/battles/" + chosen + "-vs-" + monster + "-repeat-" + direction + "-5s.mp4",
      finale: "/videos/battles/" + chosen + "-vs-" + monster + "-final-" + direction + "-5s.mp4",
      src: "/videos/battles/" + chosen + "-vs-" + monster + "-" + (finalBattle ? "final" : "repeat") + "-" + direction + "-5s.mp4"
    };
  }
  return {appearances: listAppearances, appearance: appearance, battleMedia: battleMedia, monsters: monsters.slice(), flanks: flank.slice()};
});
