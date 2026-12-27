/* Journey hero roster and creation view. */
(function() {
  "use strict";
  var api = window.FinkHeroStore, shell = document.getElementById("refactor-app-shell");
  if (!api || !shell) return;
  var roster = document.getElementById("refactor-hero-roster"), message = document.getElementById("refactor-hero-message");
  // The create-hero form was removed from the interface: the app is played as a
  // single anonymous/Journey player, so no other hero may be created here.
  // The hero store keeps its createHero capability for other callers.
  var renameForm = document.getElementById("refactor-rename-hero-form"), renameInput = document.getElementById("refactor-rename-hero-name");
  var renameCurrent = document.getElementById("refactor-rename-hero-current"), renameMessage = document.getElementById("refactor-rename-hero-message");
  var paging = document.getElementById("refactor-hero-paging"), previous = document.getElementById("refactor-hero-prev"), next = document.getElementById("refactor-hero-next"), pageLabel = document.getElementById("refactor-hero-page");
  // The selected hero's identity line is rendered by the roster button itself,
  // which is the clickable control that selects the hero.
  var page = 0, pageSize = 6;
  function renderContent() {
    var store = api.create(), active = store.active(), heroes = store.list();
    var pages = Math.max(1, Math.ceil(heroes.length / pageSize));
    page = Math.min(page, pages - 1);
    var visible = heroes.slice(page * pageSize, page * pageSize + pageSize);
    roster.innerHTML = visible.map(function(hero) {
      var state = hero.state || {}, selected = active && active.id === hero.id;
      return "<button type='button' class='refactor_mode_action" + (selected ? " is-active" : "") + "' data-hero-id='" + hero.id.replace(/'/g, "&#39;") + "'" + (selected ? " aria-current='true'" : "") + ">" + hero.name + " · Realm " + state.realm + " · " + (hero.rescueKeys || 0) + " keys</button>";
    }).join(" ");
    Array.prototype.forEach.call(roster.querySelectorAll("[data-hero-id]"), function(button) {
      button.addEventListener("click", function() {
        var selectedHero = heroes.filter(function(hero) { return hero.id === button.getAttribute("data-hero-id"); })[0];
        if (!selectedHero) return;
        store.select(selectedHero.name);
        message.textContent = selectedHero.name + " selected.";
        document.dispatchEvent(new CustomEvent("fink:hero-changed"));
      });
    });
    paging.hidden = heroes.length <= pageSize;
    pageLabel.textContent = "Page " + (page + 1) + " of " + pages;
    previous.disabled = page === 0;
    next.disabled = page >= pages - 1;
    renameCurrent.textContent = active ? "Correct the selected hero name." : "Choose a hero to correct its name.";
    renameForm.hidden = !active;
  }
  function render() {
    try { renderContent(); }
    catch (error) {
      // Keep the hero screen usable while preserving unreadable wallet data.
      roster.textContent = "Heroes are unavailable because the Rescue Key wallet could not be read safely. No progress was changed.";
      message.textContent = "Wallet read failed. Check storage before saving Journey progress.";
      paging.hidden = true;
      renameForm.hidden = true;
    }
  }
  previous.addEventListener("click", function() { if (page > 0) { page -= 1; render(); } });
  next.addEventListener("click", function() { var total = api.create().count(); if (page < Math.ceil(total / pageSize) - 1) { page += 1; render(); } });
  renameForm.addEventListener("submit", function(event) {
    event.preventDefault();
    var store = api.create(), active = store.active(), newName = String(renameInput.value || "").trim();
    if (!active) return;
    if (!api.validName(newName)) { renameMessage.textContent = "Choose a real player name (not Player 1, Player 2, or Computer)."; return; }
    if (!window.confirm("Change " + active.name + " to " + newName + "? Their Journey data and scores will keep following this hero.")) return;
    var result = store.renameHero(active.name, newName);
    if (!result.ok) { renameMessage.textContent = result.reason === "name-taken" ? "That name already belongs to another player or hero." : "That hero name could not be changed."; return; }
    renameInput.value = ""; renameMessage.textContent = active.name + " is now " + newName + "."; message.textContent = ""; render();
    document.dispatchEvent(new CustomEvent("fink:hero-changed"));
  });
  document.addEventListener("fink:route-changed", function(event) { if (event.detail && event.detail.route === "hero") render(); });
  render();
})();
