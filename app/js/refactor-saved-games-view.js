/* Saved human-game board for the persistent refactor shell. */
(function() {
  "use strict";
  var storeApi = window.FinkMatchStore;
  var app = window.FinkRefactorShell;
  var content = document.getElementById("refactor-saved-games-content");
  if (!storeApi || !app || !content) return;
  function escape(text) { return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function label(match) {
    var players = match.config.players;
    var mode = match.config.mode === "continuous" ? "Continuous" : "Single";
    var round = match.config.mode === "continuous" ? " · Round " + (match.continuousRound || 1) : "";
    return mode + round + " · " + players.red.name + " vs " + players.yellow.name + " · " + match.config.linkTarget + " links";
  }
  function render() {
    var saved = storeApi.create().load().savedMatches;
    var entries = Object.keys(saved).map(function(key) { return {key: key, match: saved[key]}; }).filter(function(entry) {
      var players = entry.match && entry.match.config && entry.match.config.players;
      return players && (players.red.kind === "human" || players.yellow.kind === "human") && entry.match.status === "playing";
    });
    if (!entries.length) { content.innerHTML = "<p>No paused human games yet.</p>"; return; }
    content.innerHTML = entries.map(function(entry) {
      return "<article class='refactor_saved_game'><strong>" + escape(label(entry.match)) + "</strong><p>Paused and ready to resume.</p><div><button type='button' data-resume='" + encodeURIComponent(entry.key) + "'>Resume game</button><button type='button' data-delete='" + encodeURIComponent(entry.key) + "'>Delete saved game</button></div></article>";
    }).join("");
  }
  content.addEventListener("click", function(event) {
    var encoded = event.target.getAttribute("data-resume") || event.target.getAttribute("data-delete");
    if (!encoded) return;
    var key = decodeURIComponent(encoded);
    if (event.target.hasAttribute("data-resume")) document.dispatchEvent(new CustomEvent("fink:resume-saved-game", {detail: {key: key}}));
    else document.dispatchEvent(new CustomEvent("fink:delete-saved-game", {detail: {key: key}}));
  });
  document.addEventListener("fink:saved-games-changed", render);
  document.addEventListener("fink:route-changed", function(event) { if (event.detail && event.detail.route === "saved-games") render(); });
  render();
})();
