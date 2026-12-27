/* Shared identity avatar markup for the refactored shell. */
(function(root) {
  "use strict";
  var heroIds = ["hero-01-blue", "hero-02-green", "hero-03-turquoise", "hero-04-red", "hero-05-redbeard"];
  var monsterIds = [
    "01-fire-imp",
    "02-ice-dragon",
    "03-forest-demon",
    "04-stone-brute",
    "05-spectral-flame",
    "06-swamp-reaper",
    "07-volcanic-colossus",
    "08-spider-demon",
    "09-crystal-serpent",
    "10-armoured-knight",
    "11-shadow-wyrm",
    "12-ember-golem",
    "13-moon-stalker",
    "14-thorn-queen",
    "15-void-titan"
  ];
  var monsterCount = monsterIds.length;
  function heroFor(name) {
    if (!root.FinkHeroStore || !name) return null;
    var target = String(name).trim().toLowerCase();
    return root.FinkHeroStore.create().list().filter(function(hero) { return String(hero.name || "").trim().toLowerCase() === target; })[0] || null;
  }
  function heroIndex(id) { var index = heroIds.indexOf(id); return index < 0 ? 0 : index; }
  function monsterIndex(participant, side, seed) {
    var explicit = participant && Number(participant.monsterAvatarIndex);
    if (Number.isInteger(explicit) && explicit >= 0 && explicit < monsterCount) return explicit;
    var value = Math.abs(Number(seed) || 0);
    return (value + (side === "yellow" ? 1 : 0)) % monsterCount;
  }
  function heroImage(id) { return "images/heroes-gallery/" + id + ".png"; }
  function imageStyle(path) { return " style=\"background-image:url('" + path + "');background-size:cover;background-position:center\""; }
  function piece(participant, side, seed) {
    participant = participant || {};
    if (participant.kind === "computer") return "<span class='fink_piece_avatar fink_monster_avatar monster-atlas monster-atlas-" + (monsterIndex(participant, side, seed) + 1) + "' aria-hidden='true'></span>";
    var hero = heroFor(participant.name), appearanceId = hero && hero.appearanceId;
    if (appearanceId) return "<span class='fink_piece_avatar fink_hero_piece hero-atlas hero-atlas-" + (heroIndex(appearanceId) + 1) + "'" + imageStyle(heroImage(appearanceId)) + " aria-hidden='true'></span>";
    return "<span class='fink_piece_avatar fink_player_dot' aria-hidden='true'></span>";
  }
  function badge(name) {
    var hero = heroFor(name), appearanceId = hero && hero.appearanceId;
    return appearanceId ? "<span class='fink_identity_avatar hero-atlas hero-atlas-" + (heroIndex(appearanceId) + 1) + "'" + imageStyle(heroImage(appearanceId)) + " aria-hidden='true'></span>" : "<span class='fink_identity_avatar fink_player_dot' aria-hidden='true'></span>";
  }
  function monsterImage(index) {
    return "images/monsters-gallery/correct-gallery/" + monsterIds[index] + ".png";
  }
  function monsterBadge(participant, side, seed) {
    var index = monsterIndex(participant, side, seed);
    return "<span class='fink_identity_avatar fink_monster_avatar'" + imageStyle(monsterImage(index)) + " aria-hidden='true'></span>";
  }
  function randomMonsterBadge() {
    var index = Math.floor(Math.random() * monsterCount);
    return "<span class='fink_identity_avatar fink_monster_avatar'" + imageStyle(monsterImage(index)) + " aria-hidden='true'></span>";
  }
  function journeyMonsterBadge(index) {
    index = Math.max(0, Math.min(monsterCount - 1, Number(index) || 0));
    return "<span class='fink_identity_avatar fink_monster_avatar'" + imageStyle(monsterImage(index)) + " aria-hidden='true'></span>";
  }
  function journeyPiece(participant, side, index) {
    participant = participant || {};
    if (participant.kind === "computer") {
      index = Math.max(0, Math.min(monsterCount - 1, Number(index) || 0));
      return "<span class='fink_piece_avatar fink_monster_avatar'" + imageStyle(monsterImage(index)) + " aria-hidden='true'></span>";
    }
    return piece(participant, side, index);
  }

  root.FinkAvatarPresenter = {
    piece: piece,
    journeyPiece: journeyPiece,
    badge: badge,
    monsterBadge: monsterBadge,
    journeyMonsterBadge: journeyMonsterBadge,
    randomMonsterBadge: randomMonsterBadge
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
