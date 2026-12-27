/* Read-only Scoreboard and About child views for the persistent refactor shell. */
(function() {
  "use strict";
  var app = window.FinkRefactorShell;
  var keyBalanceApi = window.FinkKeyBalanceStore;
  var heroStoreApi = window.FinkHeroStore;
  var avatars = window.FinkAvatarPresenter;
  var content = document.getElementById("refactor-scoreboard-content");
  var victoryWall = document.getElementById("refactor-victory-wall-reels");
  var removeScores = document.getElementById("refactor-scoreboard-remove");
  var clearScores = document.getElementById("refactor-scoreboard-clear");
  if (!app || !keyBalanceApi || !content || !victoryWall) return;
  var keyBalances = keyBalanceApi.create();
  function escape(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function(character) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[character]; }); }
  function scores() {
    var legacy = [], refactor = [];
    try { legacy = JSON.parse(localStorage.getItem("drawscores") || "[]"); } catch (error) {}
    try { refactor = JSON.parse(localStorage.getItem("fink.refactor.scoreboard.v1") || "[]"); } catch (error) {}
    return (Array.isArray(legacy) ? legacy : []).concat(Array.isArray(refactor) ? refactor : []);
  }
  function profiles() { try { return JSON.parse(localStorage.getItem("finkPlayerProfiles") || "{}").players || {}; } catch (error) { return {}; } }
  function keyBalance(name, people) {
    if (name === "Finkputer") {
      var total = 0;
      try { var refactor = JSON.parse(localStorage.getItem("fink.refactor.profile-store.v1") || "{}").people || {}; Object.keys(refactor).forEach(function(key) { if (computerName(key) || computerName(refactor[key] && refactor[key].name)) total += Number(refactor[key].keys || 0); }); } catch (error) {}
      Object.keys(people || {}).forEach(function(key) { if (computerName(people[key] && people[key].name)) total += Number(people[key].tokens || 0); });
      return total;
    }
    return typeof keyBalances.available === "function" ? keyBalances.available(name) : keyBalances.reconcile(name);
  }
  function profileKey(name) { return String(name || "").trim().toLowerCase(); }
  function computerName(name) { return /^computer(?:\s|$)/i.test(String(name || "")); }
  function scoreName(name) { return computerName(name) ? "finkputer" : profileKey(name); }
  function aggregateScores(rows) {
    var grouped = {};
    rows.forEach(function(row) {
      if (!row || !row.name) return;
      var name = computerName(row.name) ? "Finkputer" : String(row.name);
      var key = name.toLowerCase();
      if (!grouped[key]) grouped[key] = {name: name, red: 0, yellow: 0, total: 0};
      var wins = Number(row.win || 0);
      var winningSide = String(row.side || row.mode || "").toLowerCase();
      if (winningSide === "red") grouped[key].red += wins;
      if (winningSide === "yellow") grouped[key].yellow += wins;
      grouped[key].total += wins;
    });
    return Object.keys(grouped).map(function(key) { return grouped[key]; });
  }
  function renderScoreboard() {
    var rows = aggregateScores(scores()).sort(function(first, second) { return second.total - first.total; });
    if (!rows.length) { content.innerHTML = "<p class='refactor_app_note'>No scores yet. Finish a game to start your leaderboard.</p>"; return; }
    var people = profiles();
    content.innerHTML = "<table class='refactor_score_table'><thead><tr><th>Select</th><th>Player</th><th>Red wins</th><th>Yellow wins</th><th>Total wins</th><th>Keys</th></tr></thead><tbody>" + rows.map(function(row) { var avatar = avatars ? (computerName(row.name) ? avatars.randomMonsterBadge() : avatars.badge(row.name)) : ""; return "<tr><td><input type='checkbox' class='refactor-score-select' value='" + escape(row.name) + "' aria-label='Select " + escape(row.name) + "'></td><td>" + avatar + escape(row.name) + "</td><td>" + escape(row.red) + "</td><td>" + escape(row.yellow) + "</td><td>" + escape(row.total) + "</td><td>" + escape(keyBalance(row.name, people)) + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  removeScores.addEventListener("click", function() {
    var selected = Array.prototype.map.call(content.querySelectorAll(".refactor-score-select:checked"), function(input) { return scoreName(input.value); });
    if (!selected.length) { window.alert("Select at least one player first."); return; }
    if (!window.confirm("Remove the selected players and all of their scores, heroes, Journey progress, Wall of Fame entries, and Rescue Keys?")) return;
    selected.forEach(function(name) { if (name !== "finkputer" && heroStoreApi) heroStoreApi.create().removeHero(name); });
    renderScoreboard();
  });
  clearScores.addEventListener("click", function() {
    if (!window.confirm("Clear the scoreboard and remove every named player from Fink, including heroes, Journey progress, Wall of Fame entries, and Rescue Keys?")) return;
    var names = aggregateScores(scores()).map(function(row) { return row.name; });
    names.forEach(function(name) { if (name !== "Finkputer" && heroStoreApi) heroStoreApi.create().removeHero(name); });
    localStorage.setItem("drawscores", "[]");
    localStorage.setItem("fink.refactor.scoreboard.v1", "[]");
    renderScoreboard();
  });
  var reportBug = document.getElementById("refactor-report-bug"), reset = document.getElementById("refactor-factory-reset"), reportStatus = document.getElementById("refactor-report-status");
  var releaseApi = window.FinkReleaseMetadata || null;
  function releaseSummary() {
    if (releaseApi && typeof releaseApi.summary === "function") return releaseApi.summary();
    return {
      appName: "Finklinks",
      productVersion: "Not available",
      platform: "Web",
      buildIdentifier: "Not available",
      buildDate: "Not available",
      releaseDate: "Not published",
      releaseChannel: "development",
      releaseState: "unpublished-development"
    };
  }
  function renderAbout() {
    var meta = releaseSummary();
    var appEl = document.getElementById("refactor-about-app");
    var verEl = document.getElementById("refactor-about-version");
    var platEl = document.getElementById("refactor-about-platform");
    var buildEl = document.getElementById("refactor-about-build");
    var dateEl = document.getElementById("refactor-about-release-date");
    var typeEl = document.getElementById("refactor-about-build-type");
    if (appEl) appEl.textContent = meta.appName || "Finklinks";
    if (verEl) verEl.textContent = meta.productVersion || "Not available";
    if (platEl) platEl.textContent = meta.platform || "Web";
    if (buildEl) buildEl.textContent = meta.buildIdentifier || "Not available";
    if (dateEl) dateEl.textContent = (meta.releaseDate && meta.releaseDate !== "Not published") ? meta.releaseDate : "Not published";
    if (typeEl) typeEl.textContent = meta.buildType || "development";
    var copyDiag = document.getElementById("refactor-about-copy-diagnostics");
    if (copyDiag) {
      copyDiag.addEventListener("click", function () {
        var text = diagnosticReport();
        var done = false;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          done = navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return false; });
        }
        if (!done) {
          try {
            var ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.left = "-9999px";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            done = Promise.resolve(true);
          } catch (e) { done = Promise.resolve(false); }
        }
        done.then(function (ok) {
          var prev = copyDiag.textContent;
          copyDiag.textContent = ok ? "Diagnostic information copied." : "Copy not supported on this device.";
          setTimeout(function () { copyDiag.textContent = prev; }, 2000);
        });
      });
    }
  }

  function diagnosticReport() {
    var hero = heroStoreApi ? heroStoreApi.create().readActive() : null, state = hero && hero.state || {};
    var meta = releaseSummary();
    return [
      "Fink bug report",
      "Date/time: " + new Date().toISOString(),
      "App: " + (meta.appName || "Finklinks"),
      "Version: " + (meta.productVersion || "unknown"),
      "Platform: " + (meta.platform || "unknown"),
      "Build: " + (meta.buildIdentifier || "unknown"),
      "Build date: " + (meta.buildDate || "unknown"),
      "Release date: " + (meta.releaseDate || "Not published"),
      "Release channel: " + (meta.releaseChannel || "unknown"),
      "Build type: " + (meta.buildType || "unknown"),
      "Route: " + (window.location.hash || "#unknown"),
      "Hero: " + (hero && hero.name || "unknown"),
      "Journey: Realm " + (state.realm || 1) + ", zone " + (state.zone || 0) + ", battle " + (state.battle || 0) + ", victories " + (state.totalVictories || 0),
      "User agent: " + navigator.userAgent,
      "Trace: " + JSON.stringify(window.FinkDiagnosticTrace || [])
    ].join("\n");
  }
  if (reportBug) reportBug.addEventListener("click", function(event) {
    event.preventDefault();
    if (window.FinkAppRouter && window.FinkAppRouter.navigate) window.FinkAppRouter.navigate("report-issue");
    else if (window.location) window.location.hash = "#report-issue";
  });
  // Report an Issue form (replicates the ChronoBible reporting solution).
  (function initReportIssueForm() {
    var form = document.getElementById("refactor-report-form");
    if (!form) return;
    var catEl = document.getElementById("refactor-report-category");
    var subjectEl = document.getElementById("refactor-report-subject");
    var descEl = document.getElementById("refactor-report-description");
    var emailEl = document.getElementById("refactor-report-email");
    var statusEl = document.getElementById("refactor-report-status");
    var submitBtn = document.getElementById("refactor-report-submit");
    var clearBtn = document.getElementById("refactor-report-clear");
    var diagEl = document.getElementById("refactor-report-diagnostics");
    function setStatus(text, ok) {
      if (!statusEl) return;
      statusEl.textContent = text || "";
      statusEl.hidden = !text;
      statusEl.style.color = ok === false ? "#b00020" : (ok === true ? "#0b6b2f" : "");
    }
    function showDiagnostics() {
      var d = window.FinkReporting ? window.FinkReporting.collectDiagnostics() : null;
      if (!diagEl || !d) return;
      diagEl.textContent = "Diagnostics: version " + d.productVersion + " · platform " + d.platform +
        " · build " + d.buildIdentifier + " · build type " + d.buildType +
        " · " + (d.userAgent ? "device/UA captured" : "no device data");
      diagEl.hidden = false;
    }
    if (submitBtn) submitBtn.addEventListener("click", function () { showDiagnostics(); });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      form.reset();
      if (statusEl) { statusEl.textContent = ""; statusEl.hidden = true; }
      if (diagEl) diagEl.hidden = true;
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      showDiagnostics();
      var category = (catEl && catEl.value) || "bug";
      var subject = (subjectEl && subjectEl.value || "").trim();
      var description = (descEl && descEl.value || "").trim();
      var email = (emailEl && emailEl.value || "").trim();
      if (subject.length < 10) { setStatus("Please write a subject of at least 10 characters.", false); return; }
      if (description.length < 10) { setStatus("Please describe the issue in at least 10 characters.", false); return; }
      if (email && !window.FinkReporting) { setStatus("Please enter a valid email address or leave it blank.", false); return; }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setStatus("Please enter a valid email address or leave it blank.", false); return; }
      if (!window.FinkReporting) { setStatus("Reporting is not available on this build. Please contact support directly.", false); return; }
      if (!window.FinkReporting.isReportingConfigured()) { setStatus("Reporting is not configured on this build. Please contact support directly.", false); return; }
      setStatus("Submitting your report...");
      submitBtn.disabled = true;
      var payload = window.FinkReporting.buildReportPayload({ category: category, subject: subject, description: description, email: email });
      window.FinkReporting.submitReport(payload).then(function (result) {
        submitBtn.disabled = false;
        if (result && result.ok) {
          setStatus("Thank you. Your report was received." + (result.reference ? " Reference: " + result.reference + "." : ""), true);
          form.reset();
          if (diagEl) diagEl.hidden = true;
        } else {
          setStatus((result && result.message) || "The report could not be submitted. Please try again later.", false);
        }
      }).catch(function (err) {
        submitBtn.disabled = false;
        setStatus("The report could not be submitted. Please try again later.", false);
      });
    });
  })();
  document.addEventListener("click", function(event) { if (reportStatus && event.target !== reportBug && !reportStatus.contains(event.target)) reportStatus.hidden = true; });
  if (reset) reset.addEventListener("click", function() {
    if (!window.confirm("Factory reset Fink on this device? This permanently removes all players, heroes, scores, keys, Journey progress, saved games, and settings.")) return;
    try {
      var remove = [];
      for (var index = 0; index < localStorage.length; index += 1) { var key = localStorage.key(index); if (/^fink/i.test(key) || key === "drawscores" || key === "appearance" || key === "player1" || key === "player2" || key === "journeyBattleActive") remove.push(key); }
      remove.forEach(function(key) { localStorage.removeItem(key); });
      sessionStorage.clear();
    } finally { window.location.reload(); }
  });
  function journeyAchievementText(count) {
    var victories = Math.max(0, Number(count) || 0);
    var realms = Math.max(1, Math.ceil(victories / 15));
    return victories + (victories === 1 ? " battle victory" : " battle victories") +
      " in " + realms + (realms === 1 ? " realm" : " realms");
  }
  function renderVictoryWall() {
    var legacyProfiles = profiles(), heroesById = {};
    if (heroStoreApi) heroStoreApi.create().list().forEach(function(hero) {
      var heroId = profileKey(hero.name), legacy = legacyProfiles[heroId] || {};
      heroesById[heroId] = {name: hero.name, victories: Math.max(Number(hero.state && hero.state.totalVictories || 0), Number(legacy.journeyWins || 0))};
    });
    Object.keys(legacyProfiles).forEach(function(heroId) {
      var profile = legacyProfiles[heroId];
      if (!profile || !profile.name || computerName(profile.name)) return;
      if (!heroesById[profileKey(profile.name)]) heroesById[profileKey(profile.name)] = {name: profile.name, victories: Number(profile.journeyWins || 0)};
    });
    var heroes = Object.keys(heroesById).map(function(heroId) { return heroesById[heroId]; }).sort(function(first, second) { return second.victories - first.victories || first.name.localeCompare(second.name); });
    victoryWall.innerHTML = heroes.length ? heroes.map(function(hero, index) { var count = Math.max(0, hero.victories); return "<article class='refactor_victory_reel'>" + (avatars ? avatars.badge(hero.name) : "") + "<div><strong><span class='refactor_victory_rank'>#" + (index + 1) + "</span> " + escape(hero.name) + "</strong><small>" + journeyAchievementText(count) + "</small></div></article>"; }).join("") : "<p class='refactor_info_card'>Create a Journey hero to begin the Wall of Fame.</p>";
  }
  document.addEventListener("fink:route-changed", function(event) { if (!event.detail) return; if (event.detail.route === "scoreboard") renderScoreboard(); if (event.detail.route === "victory-wall") renderVictoryWall(); if (event.detail.route === "help") renderAbout(); });
  renderAbout();
})();
