/* Idle invasion attract mode. It never writes gameplay state and never bypasses device unlock. */
(function() {
  "use strict";
  var overlay = document.getElementById("refactor-invasion-saver"), app = window.FinkRefactorShell;
  if (!overlay || !app) return;
  var idleTimer = null, wasHidden = false, idleMs = 120000;
  function clearIdle() { if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; } }
  function startIdle() { clearIdle(); idleTimer = setTimeout(open, idleMs); }
  function open() { clearIdle(); overlay.hidden = false; overlay.focus(); try { app.audio.suspend(); } catch (error) {} }
  function close() { overlay.hidden = true; startIdle(); try { app.audio.resume(); } catch (error) {} app.router.navigate("home"); }
  ["pointerdown", "touchstart", "keydown", "mousemove"].forEach(function(type) { document.addEventListener(type, function(event) { if (!overlay.hidden) { close(); return; } if (event.target && overlay.contains(event.target)) return; startIdle(); }, {passive: true}); });
  document.addEventListener("visibilitychange", function() { if (document.visibilityState === "hidden") { wasHidden = true; clearIdle(); return; } if (wasHidden) { wasHidden = false; open(); } else startIdle(); });
  overlay.addEventListener("click", close);
  overlay.addEventListener("keydown", function(event) { if (event.key === "Escape" || event.key === "Enter" || event.key === " ") { event.preventDefault(); close(); } });
  overlay.tabIndex = -1;
  startIdle();
})();
