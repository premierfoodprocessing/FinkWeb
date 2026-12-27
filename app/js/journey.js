(function() {
  "use strict";

  var locations = [
    { icon: "⌂", monsterGlyph: "☻", scene: "village", mapTheme: "village", roadAnchor: [51, 92], name: "Quiet Village", obstacleName: "hay bale", quip: "Even the chickens stopped crossing the road. To be fair, the road stopped first.", story: "Reconnect the village road and bring the scattered neighbours home. The villagers have formed a rescue committee, but it is currently arguing about biscuits.", activity: "Lanterns flicker as villagers search for one another.", effect: "Each restored link lights another cottage.", future: "Help villagers carry supplies and choose which home is restored next." },
    { icon: "✹", monsterGlyph: "♨", scene: "mill", mapTheme: "mill", roadAnchor: [26, 78], name: "Burning Mill", obstacleName: "fire sprites", quip: "The miller asked for more heat. The fire sprites took that personally.", story: "Complete the link to carry water uphill and extinguish the mill fire. Please save the flour before every loaf in the Realm becomes aggressively toasted.", activity: "The wheel turns, flames climb, and water buckets race uphill.", effect: "Winning links drive the water chain towards the blaze.", future: "Direct a bucket line, rescue flour sacks, or calm runaway fire sprites." },
    { icon: "≋", monsterGlyph: "◈", scene: "bridge", mapTheme: "bridge", roadAnchor: [49, 64], name: "Broken Bridge", obstacleName: "broken stones", quip: "The bridge says it is not broken—just exploring a more flexible career.", story: "Rebuild the river crossing before the spring floods arrive. The bridge remains confident that several missing pieces are merely a design choice.", activity: "The river surges beneath stones that rise with every victory.", effect: "Each link locks a new bridge span into place.", future: "Choose safe stones and guide a stranded traveller across the current." },
    { icon: "♣", monsterGlyph: "✤", scene: "wood", mapTheme: "wood", roadAnchor: [64, 56], name: "Whispering Wood", obstacleName: "thorn creatures", quip: "The trees know who broke the links. Unfortunately, they only speak in rustles and terrible riddles.", story: "Awaken the old paths and guide the woodland spirits through the mist. Ignore any shrub claiming to be a shortcut; it is probably selling something.", activity: "Mist drifts while tiny path-lights blink between the trees.", effect: "Linked paths push the thorn creatures back into shadow.", future: "Follow whispered clues, gather light seeds, or reveal a hidden trail." },
    { icon: "◉", monsterGlyph: "●", scene: "giant", mapTheme: "giant", roadAnchor: [48, 48], name: "Sleeping Giant", obstacleName: "boulders", quip: "Reconnect this area quietly. The giant is grumpy before breakfast.", story: "Restore the heart-link that has kept the stone guardian asleep. Heroic shouting is discouraged until the giant has located its slippers.", activity: "The mountain breathes and loose boulders tremble with each rumble.", effect: "A completed link steadies one piece of the guardian’s heart.", future: "Read the giant’s runes and choose which ancient memory to awaken." },
    { icon: "♜", monsterGlyph: "♜", scene: "castle", mapTheme: "castle", roadAnchor: [78, 40], name: "Shattered Castle", obstacleName: "armour ghosts", quip: "The castle has excellent views, mostly because several walls are missing.", story: "Reconnect the castle road and bring light back to its towers. The armour ghosts insist they are security staff, despite possessing no references.", activity: "Ghostly banners move as windows relight across the ruins.", effect: "Every link restores a chamber and weakens the spectral guard.", future: "Explore a restored room, recover a crest, or challenge the armour ghosts." },
    { icon: "⚙", monsterGlyph: "⚙", scene: "mill", mapTheme: "pass", roadAnchor: [64, 32], name: "Clockwork Pass", obstacleName: "rust beasts", quip: "The mountain engines have stopped. Someone apparently misplaced the enormous wind-up key.", story: "Restart the mountain engines and reopen the pass. The machinery is ancient, dramatic, and offended by modern maintenance schedules.", activity: "Ancient gears shudder beneath the snow.", effect: "Linked paths turn another section of the great mechanism.", future: "Tune the gear train and rescue trapped travellers." },
    { icon: "✦", monsterGlyph: "◌", scene: "wood", mapTheme: "marsh", roadAnchor: [48, 25], name: "Starfall Marsh", obstacleName: "mist spirits", quip: "The stars fell into the marsh. The marsh has declined to return them.", story: "Guide fallen starlight through the flooded paths. Keep your boots close; the mist spirits collect footwear and deny everything.", activity: "Blue lights drift while path-lights blink between the reeds.", effect: "Each restored link reveals safe ground.", future: "Collect star fragments and map the hidden causeways." },
    { icon: "▲", monsterGlyph: "▲", scene: "giant", mapTheme: "peak", roadAnchor: [80, 17], name: "Thunder Peak", obstacleName: "storm stones", quip: "The weather forecast says: loud, pointy, and extremely inconvenient.", story: "Carry the repaired link through the heart of the storm. The thunder believes it is giving an important speech, so polite applause may help.", activity: "Lightning crawls across the mountain crown.", effect: "Every victory grounds another surge.", future: "Read the giant’s runes and shelter the climbing party." },
    { icon: "◆", monsterGlyph: "✥", scene: "castle", mapTheme: "rift", roadAnchor: [51, 9], name: "Rift Citadel", obstacleName: "rift guards", quip: "The final fracture is guarded by professionals. Sadly, they are professionally annoying.", story: "Close the final fracture and restore the Realm. The Finkputer calls this impossible, which is machine language for ‘please prove me wrong.’", activity: "The broken sky pulses above the last gate.", effect: "Completed links stitch the horizon together.", future: "Enter the restored citadel and choose the next Realm." }
  ];

  function monsterMarker(location) {
    return '<span class="encounter_monster monster_' + location.scene + ' monster_index_' + locations.indexOf(location) + '" aria-hidden="true"></span>';
  }

  var monsterBattleAdjectives = ["Cinder", "Tide", "Briar", "Granite", "Gloam", "Rust", "Moon", "Storm", "Rift", "Moss", "Ember", "Frost"];
  var monsterBattleCreatures = ["Imp", "Gargoyle", "Crawler", "Brute", "Wraith", "Beast", "Sprite", "Hound", "Warden", "Maw", "Strider", "Oracle"];
  function battleMonsterName(zone, battle) {
    var slot = ((zone * JOURNEY_BATTLES_PER_ZONE) + battle) % (monsterBattleAdjectives.length * monsterBattleCreatures.length);
    return monsterBattleAdjectives[Math.floor(slot / monsterBattleCreatures.length)] + " " + monsterBattleCreatures[slot % monsterBattleCreatures.length] + " " + (zone + 1) + "–" + (battle + 1);
  }

  var JOURNEY_INTRODUCTIONS_KEY = "finkJourneyIntroductionsSeen";
  var JOURNEY_TRANSITION_TRACE_KEY = "finkJourneyTransitionTrace";
  var journeyAutoStartTimers = [];
  var journeyCrossoverPending = null;

  // The illustrated road winds from the bottom of the canvas to the top.
  // Keeping one shared path makes past, current, and future encounters line up.
  var journeyPath = [
    { left: 51, top: 94, angle: -18 }, { left: 64, top: 86, angle: 20 },
    { left: 67, top: 78, angle: 18 }, { left: 47, top: 70, angle: -20 },
    { left: 50, top: 62, angle: -14 }, { left: 63, top: 54, angle: 18 },
    { left: 53, top: 46, angle: -16 }, { left: 43, top: 38, angle: -20 },
    { left: 56, top: 30, angle: 18 }, { left: 63, top: 22, angle: 16 }
  ];

  function placeJourneyEncounter(element, index) {
    var location = locations[((index % locations.length) + locations.length) % locations.length];
    var point = location.roadAnchor || journeyPath[((index % journeyPath.length) + journeyPath.length) % journeyPath.length];
    element.style.left = (Array.isArray(point) ? point[0] : point.left) + "%";
    element.style.top = (Array.isArray(point) ? point[1] : point.top) + "%";
    element.style.setProperty("--monster-angle", point.angle + "deg");
  }

  var realmNames = [
    "The Broken Links",
    "The Gathering Storm",
    "The Shadow Road",
    "The Clockwork Siege",
    "The Endless Rift"
  ];

  function realmTitle(realm) {
    if (realm <= realmNames.length) return realmNames[realm - 1];
    return "The Eternal Journey " + realm;
  }

  function battlePips(completed) {
    var pips = "";
    for (var index = 0; index < JOURNEY_BATTLES_PER_ZONE; index++) {
      pips += '<i class="battle_pip' + (index < completed ? " complete" : "") + '"></i>';
    }
    return pips;
  }

  function journeyHeroProfile(playerName) {
    if (!playerName) return null;
    try {
      var profiles = JSON.parse(localStorage.getItem("finkPlayerProfiles") || "{}");
      return profiles.players && profiles.players[journeyProfileId(playerName)] || null;
    } catch (error) { return null; }
  }

  function renderJourneyHero(playerName) {
    var profile = journeyHeroProfile(playerName);
    var name = profile && profile.name || playerName || "Hero";
    var keys = profile && parseInt(profile.tokens, 10) || 0;
    var initial = name.trim().charAt(0).toUpperCase() || "?";
    document.getElementById("journey-hero-avatar").textContent = initial;
    document.getElementById("journey-hero-name").textContent = name;
    document.getElementById("journey-hero-keys").innerHTML = '<span class="silver_key_icon" aria-hidden="true">🔑</span> ' + keys + " Silver Keys";
    document.getElementById("journey-hero-badge").setAttribute("aria-label", "Journey hero: " + name + ", " + keys + " Silver Keys");
  }

  var renderedState = null;
  var missionOverlaySide = "right";
  var lastJourneyScrollTop = 0;

  function layoutBattlePips() {
    var needsRetry = false;
    document.querySelectorAll(".battle_pips").forEach(function(track) {
      var width = track.clientWidth;
      var height = track.clientHeight;
      if (!width || !height) {
        // Hidden checkpoint content has no layout by design; only retry
        // visible markers whose dimensions are temporarily unavailable.
        if (track.offsetParent !== null) needsRetry = true;
        return;
      }
      var radius = Math.max(0, Math.min(width, height) / 2 - 5);
      track.querySelectorAll(".battle_pip").forEach(function(pip, index) {
        var angle = -Math.PI / 2 + index * Math.PI * 2 / JOURNEY_BATTLES_PER_ZONE;
        pip.style.left = width / 2 + Math.cos(angle) * radius + "px";
        pip.style.top = height / 2 + Math.sin(angle) * radius + "px";
      });
    });
    // Journey markers can be painted during the same frame that their
    // containers are inserted. Retry after layout settles so completed
    // encounter rings never collapse onto the defeated monster.
    if (needsRetry) {
      window.requestAnimationFrame(function() {
        window.requestAnimationFrame(layoutBattlePips);
      });
    }
  }

  function positionMissionOverlay() {
    var map = document.querySelector(".world_map");
    var overlay = document.querySelector(".mission_overlay");
    if (!map || !overlay) return;
    // Keep the message visible in the map viewport without tying it to any
    // encounter. Its absolute top follows the scroll window inside the tall
    // track, so battles can move past it while the copy remains readable.
    var track = overlay.parentElement;
    var visibleHeight = map.clientHeight;
    var overlayHeight = overlay.offsetHeight;
    var viewportTop = map.scrollTop + Math.max(10, (visibleHeight - overlayHeight) / 2);
    var maxTop = track ? Math.max(10, track.scrollHeight - overlayHeight - 10) : viewportTop;
    overlay.style.top = Math.min(viewportTop, maxTop) + "px";
    overlay.style.bottom = "auto";
    overlay.classList.toggle("mission_overlay_right", missionOverlaySide === "right");
    overlay.classList.toggle("mission_overlay_left", missionOverlaySide !== "right");
  }

  function layoutJourneyGeometry() {
    layoutBattlePips();
    positionMissionOverlay();
  }

  function renderCompletedEncounters(state) {
    var container = document.getElementById("map-completed-encounters");
    if (!container) return;
    var markers = "";
    for (var index = 0; index < state.zone; index++) {
      var location = locations[index];
      markers += '<button type="button" class="map_completed_encounter" data-index="' + index + '" aria-label="Revisit completed encounter: ' + location.name + '">' +
        '<span class="battle_pips" aria-hidden="true">' + battlePips(JOURNEY_BATTLES_PER_ZONE) + '</span>' +
        '<span class="completed_encounter_core" aria-hidden="true"><b>✓</b></span>' +
        monsterMarker(location) +
        '<small class="completed_encounter_name" aria-hidden="true">' + location.name + '</small></button>';
    }
    container.innerHTML = markers;
    Array.prototype.forEach.call(container.querySelectorAll(".map_completed_encounter"), function(marker) {
      marker.addEventListener("click", function() { openCheckpoint(parseInt(marker.getAttribute("data-index"), 10)); });
    });
    Array.prototype.forEach.call(container.querySelectorAll(".map_completed_encounter"), function(marker) {
      placeJourneyEncounter(marker, parseInt(marker.getAttribute("data-index"), 10));
    });
  }

  function renderFutureEncounters(state) {
    var container = document.getElementById("map-future-encounters");
    if (!container) return;
    var markers = "";
    var maxDistance = Math.min(9, locations.length - state.zone - 1);
    for (var distance = 1; distance <= maxDistance; distance++) {
      var location = locations[(state.zone + distance) % locations.length];
      var realmAhead = state.zone + distance >= locations.length;
      markers += '<span class="map_future_encounter" data-distance="' + distance + '" aria-label="Locked future encounter: ' +
        location.name + (realmAhead ? ", next Realm" : "") + '">' +
        '<span class="battle_pips" aria-hidden="true">' + battlePips(0) + '</span>' +
        '<span class="future_encounter_core" aria-hidden="true"><b>' + location.icon + '</b></span>' +
        monsterMarker(location) +
        '<small class="future_encounter_name" aria-hidden="true">' + location.name + '</small></span>';
    }
    container.innerHTML = markers;
    Array.prototype.forEach.call(container.querySelectorAll(".map_future_encounter"), function(marker) {
      var previewIndex = (state.zone + parseInt(marker.getAttribute("data-distance"), 10)) % locations.length;
      placeJourneyEncounter(marker, previewIndex);
      marker.addEventListener("click", function() { openCheckpoint(previewIndex); });
      marker.addEventListener("keydown", function(event) {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openCheckpoint(previewIndex); }
      });
    });
  }

  function renderJourney(previewState) {
    var state = previewState || readJourneyState();
    var current = locations[state.zone];
    var restoration = state.battle / JOURNEY_BATTLES_PER_ZONE;
    var map = document.querySelector(".world_map");
    var cameraStop = Math.min(state.zone, 3);
    var encounter = document.getElementById("map-current-encounter");
    map.style.setProperty("--restoration", restoration);
    map.setAttribute("data-camera", cameraStop);
    map.setAttribute("data-current-scene", current.scene);
    map.setAttribute("data-map-theme", current.mapTheme);
    placeJourneyEncounter(encounter, state.zone);
    encounter.querySelector(".battle_pips").innerHTML = battlePips(state.battle);
    var marker = encounter.querySelector(".encounter_monster");
    if (marker) { marker.className = "encounter_monster monster_" + current.scene + " monster_index_" + state.zone; marker.setAttribute("data-monster-name", battleMonsterName(state.zone, state.battle)); }
    encounter.setAttribute("aria-label", "Explore " + current.name + ", battle " + (state.battle + 1) + " of 24: " + battleMonsterName(state.zone, state.battle));
    renderCompletedEncounters(state);
    renderFutureEncounters(state);
    document.getElementById("realm-title").textContent = "Realm " + state.realm;
    document.getElementById("mission-title").textContent = "Mission: " + current.name;
    document.getElementById("battle-progress").textContent = "Battle " + (state.battle + 1) + " of 24 · " + state.totalVictories + " victories";
    document.getElementById("mission-story").textContent = current.quip;
    var obstacleCount = journeyObstacleCount(state);
    document.getElementById("mission-obstacles").textContent = obstacleCount + " " + current.obstacleName +
      (obstacleCount === 1 ? " blocks" : " block") + " this path";
    var scrollPositionKey = state.realm + ":" + state.zone + ":" + state.battle;
    var playerName = activeJourneyPlayerName();
    var welcomeHero = sessionStorage.getItem("finkJourneyWelcomeHero");
    renderJourneyHero(playerName);
    if (welcomeHero) sessionStorage.removeItem("finkJourneyWelcomeHero");
    document.getElementById("play-journey-battle").classList.toggle("unavailable", !playerName);
    renderedState = state;
    window.requestAnimationFrame(function() {
      var track = document.querySelector(".journey_scroll_track");
      if (track && map.dataset.scrollPositionKey !== scrollPositionKey) {
        map.scrollTop = Math.max(0, track.scrollHeight * .78 - map.clientHeight * .68);
        map.dataset.scrollPositionKey = scrollPositionKey;
      }
      layoutJourneyGeometry();
      window.requestAnimationFrame(layoutJourneyGeometry);
    });
  }

  function openCheckpoint(index) {
    var state = renderedState || readJourneyState();
    if (index < 0 || index >= locations.length) return false;
    var location = locations[index];
    var current = index === state.zone;
    var locked = index > state.zone;
    var scene = document.getElementById("checkpoint-scene");
    scene.className = "checkpoint_scene checkpoint_raster_scene scene_" + location.scene;
    scene.classList.add("scene_theme_" + location.mapTheme);
    scene.setAttribute("data-urgency", current ? Math.min(3, Math.floor(state.battle / 6)) : 0);
    scene.setAttribute("data-completed", current ? "false" : "true");
    scene.setAttribute("data-locked", locked ? "true" : "false");
    scene.setAttribute("data-zone", String(index));
    var checkpointMonster = document.getElementById("checkpoint-monster");
    checkpointMonster.className = "checkpoint_monster monster_index_" + index;
    checkpointMonster.setAttribute("aria-label", battleMonsterName(index, current ? state.battle : 0));
    var checkpointPips = document.getElementById("checkpoint-battle-pips");
    checkpointPips.innerHTML = battlePips(locked ? 0 : (current ? state.battle : JOURNEY_BATTLES_PER_ZONE));
    document.getElementById("checkpoint-kicker").textContent = locked ? "Locked preview" : (current ? "Current checkpoint" : "Restored checkpoint");
    document.getElementById("checkpoint-title").textContent = location.name;
    document.getElementById("checkpoint-status").textContent = locked ? "Locked · restore the previous mission to open this path" : (current ? "Battle " + (state.battle + 1) + " of 24 · " + journeyObstacleCount(state) + " obstacles detected" : "All 24 links restored in this Realm");
    document.getElementById("checkpoint-story").textContent = location.story;
    document.getElementById("checkpoint-activity").textContent = location.activity;
    document.getElementById("checkpoint-effect").textContent = location.effect;
    document.getElementById("checkpoint-future").textContent = location.future;
    document.getElementById("enter-checkpoint-battle").hidden = !current;
    document.getElementById("locked-checkpoint").hidden = !locked;
    document.querySelector(".journey_header").hidden = true;
    document.querySelector(".world_map").hidden = true;
    document.querySelector(".mission_card").hidden = true;
    document.querySelector(".mission_actions").hidden = true;
    document.getElementById("checkpoint-view").hidden = false;
    layoutBattlePips();
    window.scrollTo(0, 0);
    return true;
  }

  function closeCheckpoint() {
    document.getElementById("checkpoint-view").hidden = true;
    document.querySelector(".journey_header").hidden = false;
    document.querySelector(".world_map").hidden = false;
    document.querySelector(".mission_card").hidden = false;
    document.querySelector(".mission_actions").hidden = false;
    window.scrollTo(0, 0);
  }

  function prepareJourneyBattle() {
    var playerName = eligibleJourneyPlayerName();
    if (!playerName) return false;
    localStorage.setItem(JOURNEY_ACTIVE_PLAYER_KEY, playerName);
    sessionStorage.removeItem("finkJourneyReturnToGame");
    localStorage.setItem("journeyBattleActive", "true");
    localStorage.setItem("singleMulti", "continuous");
    return true;
  }

  function traceJourneyTransition(stage) {
    try {
      var state = readJourneyState();
      localStorage.setItem(JOURNEY_TRANSITION_TRACE_KEY, JSON.stringify({
        stage: stage,
        realm: state.realm,
        zone: state.zone,
        battle: state.battle,
        recordedAt: Date.now()
      }));
    } catch (error) {}
  }

  function readJourneyIntroductionsSeen() {
    try {
      var seen = JSON.parse(localStorage.getItem(JOURNEY_INTRODUCTIONS_KEY) || "{}");
      return seen && typeof seen == "object" ? seen : {};
    } catch (error) { return {}; }
  }

  function journeyIntroductionSeen(playerName) {
    return readJourneyIntroductionsSeen()[journeyProfileId(playerName)] === true;
  }

  function markJourneyIntroductionSeen(playerName) {
    if (!playerName) return false;
    var seen = readJourneyIntroductionsSeen();
    seen[journeyProfileId(playerName)] = true;
    localStorage.setItem(JOURNEY_INTRODUCTIONS_KEY, JSON.stringify(seen));
    return true;
  }

  function showJourneyIntroduction() {
    var playerName = eligibleJourneyPlayerName();
    var state = readJourneyState(playerName);
    var onboarding = window.location.search.indexOf("onboarding=1") != -1;
    if (!onboarding && (!playerName || journeyIntroductionSeen(playerName) || state.realm != 1 || state.zone != 0 || state.battle != 0)) return false;
    document.getElementById("journey-introduction").hidden = false;
    document.getElementById("begin-journey").focus();
    return true;
  }

  function closeJourneyIntroduction(beginBattle) {
    var playerName = eligibleJourneyPlayerName();
    document.getElementById("journey-introduction").hidden = true;
    if (window.location.search.indexOf("onboarding=1") != -1) {
      sessionStorage.setItem("finkJourneyStoryAwaitingHero", "true");
      window.location.href = "index.html?hero=journey";
      return true;
    }
    markJourneyIntroductionSeen(playerName);
    if (beginBattle && prepareJourneyBattle()) window.location.href = "index.html?journey=1";
    return true;
  }

  function autoStartNextJourneyBattle() {
    if (journeyCrossoverPending) return false;
    if (sessionStorage.getItem("finkJourneyAutoStart") != "true") return false;
    traceJourneyTransition("map-ready");
    document.querySelector(".mission_refrain").textContent = "Preparing the next battle…";
    function launch() {
      if (sessionStorage.getItem("finkJourneyAutoStart") != "true") return false;
      if (!eligibleJourneyPlayerName() || !prepareJourneyBattle()) {
        traceJourneyTransition("map-launch-waiting");
        return false;
      }
      traceJourneyTransition("map-launching");
      window.location.href = "index.html?journey=1";
      return true;
    }
    journeyAutoStartTimers.push(window.setTimeout(launch, 1500));
    journeyAutoStartTimers.push(window.setInterval(launch, 2500));
    return true;
  }

  function showJourneyCrossover() {
    var raw = sessionStorage.getItem("finkJourneyCrossover");
    if (!raw) return false;
    try { journeyCrossoverPending = JSON.parse(raw); }
    catch (error) { sessionStorage.removeItem("finkJourneyCrossover"); return false; }
    var from = locations[journeyCrossoverPending.fromZone];
    var to = locations[journeyCrossoverPending.toZone];
    if (!from || !to) { journeyCrossoverPending = null; sessionStorage.removeItem("finkJourneyCrossover"); return false; }
    var crossover = document.getElementById("journey-crossover");
    document.getElementById("journey-crossover-title").textContent = to.name + " is restored!";
    document.getElementById("journey-crossover-copy").textContent =
      "Your hero defeated the " + from.obstacleName + " of " + from.name + ". The fires fade, the roads reopen, and the people can safely return. A new mission awaits in " + to.name + ".";
    crossover.hidden = false;
    document.getElementById("journey-crossover-close").focus();
    return true;
  }

  function closeJourneyCrossover() {
    journeyCrossoverPending = null;
    sessionStorage.removeItem("finkJourneyCrossover");
    document.getElementById("journey-crossover").hidden = true;
    autoStartNextJourneyBattle();
    return true;
  }

  function configureOriginAction() {
    var action = document.getElementById("journey-origin-action");
    var returnRequested = window.location.search.indexOf("return=game") != -1 &&
      sessionStorage.getItem("finkJourneyReturnToGame") == "true";
    if (returnRequested) {
      action.href = "javascript:void(0)";
      action.setAttribute("aria-label", "Return to the current game");
      action.innerHTML = '<span aria-hidden="true">←</span><small>Return to game</small>';
      action.addEventListener("click", function() {
        sessionStorage.removeItem("finkJourneyReturnToGame");
        sessionStorage.setItem("finkResumeAfterJourney", "true");
        window.history.back();
      });
    } else {
      action.addEventListener("click", function() {
        sessionStorage.setItem("finkOpenSettingsOnce", "true");
      });
    }
  }

  document.getElementById("view-checkpoint").addEventListener("click", function() { openCheckpoint(readJourneyState().zone); });
  document.getElementById("map-current-encounter").addEventListener("click", function() { openCheckpoint((renderedState || readJourneyState()).zone); });
  document.getElementById("back-to-map").addEventListener("click", closeCheckpoint);
  document.getElementById("skip-journey-introduction").addEventListener("click", function() { closeJourneyIntroduction(false); });
  document.getElementById("begin-journey").addEventListener("click", function() { closeJourneyIntroduction(true); });
  document.getElementById("journey-crossover-close").addEventListener("click", closeJourneyCrossover);

  var journeyMap = document.querySelector(".world_map");
  if (journeyMap) {
    lastJourneyScrollTop = journeyMap.scrollTop;
    journeyMap.addEventListener("scroll", function() {
      var currentScrollTop = journeyMap.scrollTop;
      if (currentScrollTop === lastJourneyScrollTop) return;
      missionOverlaySide = currentScrollTop > lastJourneyScrollTop ? "right" : "left";
      lastJourneyScrollTop = currentScrollTop;
      positionMissionOverlay();
    }, { passive: true });
  }

  document.getElementById("play-journey-battle").addEventListener("click", function(event) {
    if (!prepareJourneyBattle()) event.preventDefault();
  });
  document.getElementById("enter-checkpoint-battle").addEventListener("click", function(event) {
    if (!prepareJourneyBattle()) event.preventDefault();
  });

  configureOriginAction();
  renderJourney();
  if (!showJourneyIntroduction() && !showJourneyCrossover()) autoStartNextJourneyBattle();
  window.addEventListener("resize", layoutJourneyGeometry);

  if (typeof playJourneyMonsterAmbient === "function") playJourneyMonsterAmbient();

  document.addEventListener("visibilitychange", function() {
    if (document.visibilityState === "visible") {
      console.log("Journey page visible, restarting ambient audio");
      if (typeof playJourneyMonsterAmbient === "function") playJourneyMonsterAmbient();
    } else {
      console.log("Journey page hidden, stopping ambient audio");
      if (typeof stopJourneyMonsterAmbient === "function") stopJourneyMonsterAmbient();
    }
  });
})();

var journeyAmbientLoopTimer = null;

function applyJourneyAudioSettings() {
  if (typeof aud9 === "undefined" || typeof aud10 === "undefined") return;
  var isMuted = false;
  try { isMuted = localStorage.getItem("mute") == "true"; } catch(e) {}
  if (aud9) aud9.muted = isMuted;
  if (aud10) aud10.muted = isMuted;

  var volume = 1.0;
  try {
    var volSetting = localStorage.getItem("vol_setting");
    volume = volSetting === "0.1" ? 0.1 : 1.0;
  } catch(e) {}
  if (aud9) aud9.volume = volume;
  if (aud10) aud10.volume = volume;
}

function playJourneyMonsterAmbient(){
  if (typeof aud10 === "undefined" || typeof aud9 === "undefined") {
    console.log("playJourneyMonsterAmbient: audio elements not yet created");
    return;
  }
  console.log("playJourneyMonsterAmbient called, aud10=" + (aud10 ? "found" : "not found") + ", aud9=" + (aud9 ? "found" : "not found"));
  if (journeyAmbientLoopTimer) {
    return;
  }

  if (aud10) {
    aud10.onerror = function() { console.log("aud10 error: " + aud10.error.code + " - " + aud10.error.message); };
  }
  if (aud9) {
    aud9.onerror = function() { console.log("aud9 error: " + aud9.error.code + " - " + aud9.error.message); };
  }

  var playSequence = function() {
    if (!aud10 || !aud9) {
      console.log("Audio elements not available in playSequence");
      return;
    }

    if (aud10) {
      try {
        aud10.currentTime = 0;
        aud10.loop = false;
        aud10.muted = true;
        aud10.onended = function() {
          console.log("aud10 ENDED EVENT FIRED");
          if (aud9) {
            try {
              aud9.currentTime = 0;
              aud9.loop = false;
              aud9.muted = true;
              aud9.onended = function() {
                console.log("aud9 ended, scheduling next sequence");
                journeyAmbientLoopTimer = setTimeout(playSequence, 1000);
              };
              console.log("aud9 about to play, readyState=" + aud9.readyState);
              aud9.play().then(function() {
                console.log("aud9 PLAYING SUCCESS");
                aud9.muted = localStorage.getItem("mute") != "true";
                aud9.volume = 1.0;
              }).catch(function(e) {
                console.log("aud9 PLAY FAILED: " + e);
              });
            } catch(e) {
              console.log("playJourneyMonsterAmbient roar error: " + e.message);
            }
          } else {
            console.log("aud9 NOT FOUND in onended");
          }
        };
        console.log("aud10 about to play, readyState=" + aud10.readyState);
        aud10.play().then(function() {
          console.log("aud10 PLAYING SUCCESS");
          aud10.muted = localStorage.getItem("mute") != "true";
          aud10.volume = 1.0;
        }).catch(function(e) {
          console.log("aud10 PLAY FAILED: " + e);
        });
      } catch(e) {
        console.log("playJourneyMonsterAmbient whisper error: " + e.message);
      }
    } else {
      console.log("aud10 not found!");
    }
  };
  playSequence();
}

function stopJourneyMonsterAmbient(){
  if (typeof aud9 === "undefined" || typeof aud10 === "undefined") return;
  if (journeyAmbientLoopTimer) {
    clearTimeout(journeyAmbientLoopTimer);
    journeyAmbientLoopTimer = null;
  }
  if (aud9) {
    try {
      aud9.pause();
      aud9.currentTime = 0;
    } catch(e) {
      console.log("stopJourneyMonsterAmbient roar error: " + e.message);
    }
  }
  if (aud10) {
    try {
      aud10.pause();
      aud10.currentTime = 0;
    } catch(e) {
      console.log("stopJourneyMonsterAmbient whisper error: " + e.message);
    }
  }
}
