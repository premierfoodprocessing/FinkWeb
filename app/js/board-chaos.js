/* Presentation-only board movement shared by refactored Classic and Journey. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkBoardChaos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  var DIRECTIONS = ["left", "right", "up", "down"];
  var CLASSES = DIRECTIONS.map(function(direction) { return "fink_chaos_" + direction; });
  function reducedMotion() { return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function create(board, random) {
    var timer = null, active = false;
    random = random || Math.random;
    function clearMotion() {
      if (!board) return;
      board.classList.remove.apply(board.classList, CLASSES);
    }
    function stop() {
      active = false;
      if (timer) { clearTimeout(timer); timer = null; }
      clearMotion();
    }
    function trigger() {
      if (!active || !board || reducedMotion()) return;
      var direction = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)];
      board.classList.remove.apply(board.classList, CLASSES);
      void board.offsetWidth;
      board.style.setProperty("--fink-chaos-distance", (8 + random() * 6).toFixed(1) + "px");
      board.style.setProperty("--fink-chaos-rotation", (.45 + random() * .45).toFixed(2) + "deg");
      board.classList.add("fink_chaos_" + direction);
      timer = setTimeout(function() {
        clearMotion();
        timer = null;
        schedule();
      }, 680);
    }
    function schedule() {
      if (!active || reducedMotion()) { stop(); return; }
      if (timer) clearTimeout(timer);
      timer = setTimeout(trigger, 4800 + Math.floor(random() * 6200));
    }
    function sync(shouldRun) {
      if (!shouldRun || reducedMotion()) { stop(); return; }
      if (active) return;
      active = true;
      schedule();
    }
    return {sync: sync, stop: stop};
  }
  return {create: create};
});
