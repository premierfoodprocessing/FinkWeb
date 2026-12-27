/* Compact audio controls for the persistent refactored application shell. */
(function() {
  "use strict";
  var app = window.FinkRefactorShell;
  if (!app || !app.audio) return;
  var controls = [
    {id: "refactor-audio-mute", selected: function(state) { return state.muted; }, activate: function() { app.audio.setMuted(true); }},
    {id: "refactor-audio-enable", selected: function(state) { return !state.muted; }, activate: function() { app.audio.setMuted(false); }},
    {id: "refactor-audio-low", selected: function(state) { return state.volume === "0.2"; }, activate: function() { app.audio.setVolume("0.2"); }},
    {id: "refactor-audio-high", selected: function(state) { return state.volume === "1.0"; }, activate: function() { app.audio.setVolume("1.0"); }}
  ];
  function render() {
    var state = app.audio.state();
    controls.forEach(function(control) {
      var element = document.getElementById(control.id);
      var selected = control.selected(state);
      element.classList.toggle("is-selected", selected);
      element.setAttribute("aria-pressed", selected ? "true" : "false");
    });
  }
  controls.forEach(function(control) {
    document.getElementById(control.id).addEventListener("click", function() { control.activate(); render(); });
  });
  document.addEventListener("fink:route-changed", function(event) { if (event.detail && event.detail.route === "settings") render(); });
  render();
})();
