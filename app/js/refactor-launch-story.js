/* First-launch Fink story and returning-hero recap for the persistent shell. */
(function() {
  "use strict";
  var seenKey = "fink.refactor.launch-story-seen.v1";
  var overlay = document.getElementById("refactor-launch-story");
  var kicker = document.getElementById("refactor-launch-kicker");
  var title = document.getElementById("refactor-launch-title");
  var copy = document.getElementById("refactor-launch-copy");
  var dismiss = document.getElementById("refactor-launch-dismiss");
  var replay = document.getElementById("refactor-replay-fink-story");
  var recapTimer = null;
  if (!overlay || !kicker || !title || !copy || !dismiss) return;
  function wasSeen() { try { return localStorage.getItem(seenKey) === "true"; } catch (error) { return false; } }
  function markSeen() { try { localStorage.setItem(seenKey, "true"); } catch (error) {} }
  function clearTimer() { if (recapTimer) { clearTimeout(recapTimer); recapTimer = null; } }
  function close() { clearTimer(); overlay.hidden = true; document.dispatchEvent(new CustomEvent("fink:launch-story-closed")); }
  function currentMission() {
    var hero = document.getElementById("refactor-hero-name");
    var realm = document.getElementById("refactor-realm-title");
    var mission = document.getElementById("refactor-mission-title");
    return {hero: hero && hero.textContent || "Hero", realm: realm && realm.textContent || "Realm 1", mission: (mission && mission.textContent || "Quiet Village").replace(/^Mission:\s*/, "")};
  }
  function openFull(firstLaunch) {
    clearTimer();
    kicker.textContent = firstLaunch ? "A mother sage's warning" : "The story of the Broken Links";
    title.textContent = "The Finks Broke the Links";
    copy.textContent = "Come closer, child. I am the Mother Sage, keeper of the old road stories. The Finks shattered the links between our realms and left monsters guarding every path. Defeat them one by one, restore the light, and carry the links up to the city.";
    dismiss.textContent = "Enter the Realm";
    overlay.hidden = false;
    if (firstLaunch) markSeen();
    dismiss.focus();
  }
  function openRecap() {
    var journey = currentMission();
    clearTimer();
    kicker.textContent = "Welcome back, " + journey.hero;
    title.textContent = journey.realm + " · " + journey.mission;
    copy.textContent = "The Finks still hold the broken links. Your next monster is waiting—defeat it, restore the path, and carry the Realm forward.";
    dismiss.textContent = "Dismiss";
    overlay.hidden = false;
    recapTimer = setTimeout(close, 5000);
  }
  dismiss.addEventListener("click", close);
  if (replay) replay.addEventListener("click", function() { openFull(false); });
  if (wasSeen()) openRecap(); else openFull(true);
})();
