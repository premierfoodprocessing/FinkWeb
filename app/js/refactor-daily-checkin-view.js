/* Active-hero daily check-in calendar. It awards only through the named hero's canonical key balance. */
(function() {
  "use strict";
  var checkinApi = window.FinkDailyCheckinStore, heroApi = window.FinkHeroStore, rewardApi = window.FinkRewardsBoundary;
  var overlay = document.getElementById("refactor-daily-checkin"), calendar = document.getElementById("refactor-checkin-calendar"), subtitle = document.getElementById("refactor-checkin-subtitle"), status = document.getElementById("refactor-checkin-status"), close = document.getElementById("refactor-checkin-close");
  if (!checkinApi || !heroApi || !rewardApi || !overlay || !calendar || !subtitle || !status || !close) return;
  var store = checkinApi.create(), dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], shownToday = false;
  function activeHero() { return heroApi.create().readActive(); }
  function label(date) {
    var parts = date.split("-").map(Number), value = new Date(parts[0], parts[1] - 1, parts[2]);
    return dayNames[value.getDay()] + " " + value.getDate();
  }
  function monsterImagePath(date) {
    var parts = date.split("-").map(Number), ordinal = Math.floor((Date.UTC(parts[0], parts[1] - 1, parts[2]) - Date.UTC(1970, 0, 1)) / 86400000);
    return "images/monsters-gallery/monster-" + String(((ordinal % 15) + 15) % 15 + 1).padStart(2, "0") + ".png";
  }
  function award(hero, date) {
    var playerId = window.FinkKeyBalanceStore.create().playerIdentity(hero.name).playerId;
    return rewardApi.create().grantKeys({heroName: hero.name, amount: 1, source: "daily-checkin", reference: "daily:" + playerId + ":" + date});
  }
  function render(model, awarded) {
    subtitle.textContent = model.name + " · last seven days";
    calendar.innerHTML = model.days.map(function(day) {
      var classes = "refactor_checkin_day" + (day.today ? " is-today" : "") + (day.checked ? " is-checked" : "");
      var state = day.checked ? "Monster defeated" : (day.today ? "Ready to hunt" : "No check-in");
      return "<div class='" + classes + "' role='listitem' aria-label='" + label(day.date) + ": " + state + "'><span class='refactor_checkin_date'>" + label(day.date) + "</span><span class='refactor_checkin_monster' style=\"background-image:url('" + monsterImagePath(day.date) + "')\" aria-hidden='true'></span><small>" + (day.checked ? "Slain" : day.today ? "Today" : "Missed") + "</small></div>";
    }).join("");
    status.textContent = awarded ? "Monster slain! +1 Rescue Key for " + model.name + "." : "Today's monster is already defeated. No extra key is awarded.";
  }
  function openForActive() {
    var hero = activeHero(), id = hero && hero.id;
    if (!hero || shownToday) return;
    if (window.FinkRefactorShell && window.FinkRefactorShell.router.current() === "hero") return;
    var current = checkinApi.dayKey(), claimed = store.hasClaimed(hero.name, current), awarded = false;
    var model;
    try {
      // Persist the once-per-day claim first. The wallet verifies this record;
      // retry the same idempotent reward on later openings if its write failed.
      if (!claimed) store.claim(hero.name, current);
      var reward = award(hero, current);
      if (!reward || !reward.ok) throw new Error(reward && reward.reason || "reward could not be confirmed");
      awarded = reward.granted === true;
      model = store.calendar(hero.name, current);
    } catch (error) {
      subtitle.textContent = hero.name + " · last seven days";
      calendar.innerHTML = "";
      status.textContent = "Check-in unavailable. The reward could not be confirmed (" + String(error && error.message || "storage error") + "). Try again later.";
      overlay.hidden = false;
      close.focus();
      return;
    }
    shownToday = true;
    try { sessionStorage.setItem("fink.refactor.checkin-shown.v1", current); } catch (error) {}
    render(model, awarded);
    overlay.hidden = false;
    close.focus();
  }
  close.addEventListener("click", function() { overlay.hidden = true; });
  try { shownToday = sessionStorage.getItem("fink.refactor.checkin-shown.v1") === checkinApi.dayKey(); } catch (error) {}
  document.addEventListener("fink:launch-story-closed", function() { setTimeout(openForActive, 0); });
  document.addEventListener("fink:route-changed", function(event) { if (event.detail && event.detail.route !== "hero") setTimeout(openForActive, 0); });
  setTimeout(function() { if (!document.getElementById("refactor-launch-story").hidden) return; openForActive(); }, 0);
})();
