/* Hero and monster galleries for the refactored shell. Choices persist; artwork opens full-screen. */
(function() {
  "use strict";
  var shell = document.getElementById("refactor-app-shell"), heroGallery = document.getElementById("refactor-hero-gallery"), monsterGallery = document.getElementById("refactor-monster-gallery");
  var lightbox = document.getElementById("refactor-gallery-lightbox"), lightboxTitle = document.getElementById("refactor-gallery-lightbox-title"), lightboxImage = document.getElementById("refactor-gallery-lightbox-image"), lightboxBack = document.getElementById("refactor-gallery-lightbox-back");
  var heroAvatars = [
    ["hero-01-blue", "Blue Vanguard", "Hero 1"], ["hero-02-green", "Green Ranger", "Hero 2"], ["hero-03-turquoise", "Turquoise Warden", "Hero 3"], ["hero-04-red", "Crimson Scout", "Hero 4"], ["hero-05-redbeard", "Redbeard Guardian", "Hero 5"]
  ];
  var monsterAvatars = ["Fire Imp", "Ice Dragon", "Forest Demon", "Stone Brute", "Spectral Flame", "Swamp Reaper", "Volcanic Colossus", "Spider Demon", "Crystal Serpent", "Armoured Knight", "Shadow Wyrm", "Ember Golem", "Moon Stalker", "Thorn Queen", "Void Titan"];
  if (!shell || !heroGallery || !monsterGallery) return;
  function escape(value) { return String(value).replace(/[&<>"']/g, function(character) { return {"&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "'":"&#39;"}[character]; }); }
  function closeLightbox() { if (lightbox) lightbox.hidden = true; if (lightboxImage) lightboxImage.removeAttribute("src"); }
  function openLightbox(name, source) { if (!lightbox || !lightboxTitle || !lightboxImage) return; lightboxTitle.textContent = name; lightboxImage.alt = name; lightboxImage.src = source; lightbox.hidden = false; if (lightboxBack) lightboxBack.focus(); }
  function bindDetails(container) {
    Array.prototype.forEach.call(container.querySelectorAll("[data-gallery-detail]"), function(item) {
      var open = function() { openLightbox(item.getAttribute("data-gallery-name"), item.getAttribute("data-gallery-detail")); };
      item.addEventListener("click", open);
      item.addEventListener("keydown", function(event) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } });
    });
  }
  function renderHeroes() {
    var store = window.FinkHeroStore.create(), active = store.active();
    heroGallery.innerHTML = heroAvatars.map(function(avatar, index) {
      var selected = active && active.appearanceId === avatar[0];
      return "<article class='refactor_gallery_card" + (selected ? " is-selected" : "") + "'><img class='refactor_gallery_avatar' data-gallery-detail='images/heroes-gallery/" + avatar[0] + ".png' data-gallery-name='" + escape(avatar[1]) + "' tabindex='0' role='button' src='images/heroes-gallery/" + avatar[0] + ".png' alt='View full artwork for " + escape(avatar[1]) + "'><strong>" + escape(avatar[1]) + "</strong><button type='button' data-hero-avatar='" + avatar[0] + "'>" + (selected ? "Selected" : "Use avatar") + "</button></article>";
    }).join("");
    bindDetails(heroGallery);
    Array.prototype.forEach.call(heroGallery.querySelectorAll("[data-hero-avatar]"), function(button) { button.addEventListener("click", function() { var hero = window.FinkHeroStore.create().active(); if (!hero) return; window.FinkHeroStore.create().selectAppearance(hero.name, button.getAttribute("data-hero-avatar")); document.dispatchEvent(new CustomEvent("fink:hero-changed")); renderHeroes(); }); });
  }
  function renderMonsters() {
    monsterGallery.innerHTML = monsterAvatars.map(function(name, index) { var source = "images/monsters-gallery/monster-" + String(index + 1).padStart(2, "0") + ".png"; return "<article class='refactor_gallery_card'><img class='refactor_gallery_avatar' data-gallery-detail='" + source + "' data-gallery-name='" + escape(name) + "' tabindex='0' role='button' src='" + source + "' alt='View full artwork for " + escape(name) + "'><strong>" + escape(name) + "</strong></article>"; }).join("");
    bindDetails(monsterGallery);
  }
  if (lightboxBack) lightboxBack.addEventListener("click", closeLightbox);
  if (lightbox) lightbox.addEventListener("click", function(event) { if (event.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", function(event) { if (event.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox(); });
  document.addEventListener("fink:route-changed", function(event) { if (!event.detail) return; if (event.detail.route === "hero-gallery") renderHeroes(); if (event.detail.route === "monster-gallery") renderMonsters(); });
  renderHeroes(); renderMonsters();
})();
