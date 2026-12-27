var frompage            = "";
var clicks 		          = 0;
var nextplayer          = "";
var	enables_array       = [];
var clicked_array       = [];
var newClicked          = [];
var clickedVal          = [];
var test_array          = [];
var winner              = "";
var clicked	            = [];
var playerplayed        = 0;
var rows             	  = 9;
var columns             = 9;
var player1	            = "";
var player2             = "";
var whoIsPlaying        = "";
var redPlayed           = [];
var yellowPlayed        = [];
var position            = [];
var count               = 0;
var playCount           = 0;
var playToken           = [];
var redWin              = 0;
var yelWin              = 0;
var id1;
var id2;
var id3;
var id4;
var pos;
var poskeeper           = [];
var clickhash           = new Array(4);
var clickpos            = [];
var toclick;
var mainarr             = [];
var mainarrV            = {};
var p                   = "temp";
var v                   = 0;
var vol                 = 0;
var startup_count       = 0;
var defaultScoreBoard   = [];
var score_count         = 0;
var retrieveddrawscores = [];
var listplay            = [];
var winValue            = 0;
var scoreValue          = 0;
var forDeletion         = 0;
var gameTimmer;
var fink_num_level;
var displayRED          = "<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' version='1.1' id='Capa_1' x='0px' y='0px' viewBox='0 0 13.422 13.422' style='enable-background:new 0 0 13.422 13.422;' xml:space='preserve' width='30px' height='30px'><g><circle cx='6.711' cy='6.711' r='6.711' fill='#D80027'/></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g></svg>";
var displayYELLOW       = "<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' version='1.1' id='Capa_1' x='0px' y='0px' viewBox='0 0 13.422 13.422' style='enable-background:new 0 0 13.422 13.422;' xml:space='preserve' width='30px' height='30px'><g><circle cx='6.711' cy='6.711' r='6.711' fill='#ffea4f'/></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g><g></g></svg>";
var continuousPlayCount = 0;
var newname             = "";
var newPlaydata         = "";
var currentWinner       = "";
// Keep player-facing transitions consistent. Adjust this one knob (1000–3000 ms)
// when the overall tempo needs tuning.
var FINK_UI_DELAY = 2000;
var PLAY_MESSAGE_DELAY  = FINK_UI_DELAY;
var WINNER_MESSAGE_DELAY = FINK_UI_DELAY;
var JOURNEY_WINNER_DELAY = FINK_UI_DELAY;
var JOURNEY_POST_GAME_SECONDS = FINK_UI_DELAY / 1000;
var winnerRecorded      = false;
var matchScoreRecorded  = false;
var journeyPostGamePending = false;
var journeyPostGameTimer = null;
var journeyRoundRecoveryTimer = null;
var journeyRoundRecoveryAction = null;
var journeyLaunchInProgress = false;
var monetizationGameRecorded = false;
var journeyBattleWatchdogTimer = null;
var journeyBattleLastProgressAt = 0;
var journeyResultRecoveryTimer = null;
var journeyResultRecoveryAction = null;
var moveResolutionPending = false;
var scoreboardOpenedFromPostGame = false;
var settingsOpenedFromPostGame = false;
var computerVsComputerTimer = null;
var spectatorPaused       = false;
var AUTO_MATCH_DELAY      = FINK_UI_DELAY;
var SIMULATION_TRACE_KEY  = "finkSimulationTrace";
var SIMULATION_TRACE_LIMIT = 250;
var SIMULATION_STALL_DELAY = 4000;
var simulationLastProgressAt = 0;
var simulationStallReported = false;
var simulationWatchdogTimer = null;
var NEXT_STARTER_KEY       = "finkNextStarter";
var currentStartingColor  = "red";
var startingMoveOffset    = 0;
var rescueTokensSpentThisGame = {red: 0, yellow: 0};
var activeSettingsChild = null;
var settingsChildReturnFocus = null;
var boardChaosNextMove = 0;
var boardChaosInProgress = false;
var boardChaosTimer = null;
var BOARD_CHAOS_DURATION = 680;
var BOARD_CHAOS_MIN_INTERVAL = 3000;
var BOARD_CHAOS_MAX_INTERVAL = 4000;

var COMPUTER_PACE_DELAYS = {
  relaxed: 1200,
  normal: 500,
  fast: 250,
  rapid: 120
};

var GAME_SETTING_DEFAULTS = {
  player1: "player1",
  player2: "player2",
  fink: "4",
  level: "easy",
  computerPace: "normal",
  settingEnable: "off",
  appearance: "light",
  singleMulti: "single"
};

var GAME_SETTING_VALUES = {
  fink: ["4", "5", "6"],
  level: ["easy", "medium", "hard", "very hard"],
  computerPace: ["relaxed", "normal", "fast", "rapid"],
  settingEnable: ["on", "off"],
  appearance: ["light", "dark"],
  singleMulti: ["single", "continuous", "simulated"]
};

function readGameSetting(key) {
  var value = localStorage.getItem(key);

  if (key == "level" && value == "vhard") {
    value = "very hard";
  }

  if (value == null || value === "" ||
      (GAME_SETTING_VALUES[key] && GAME_SETTING_VALUES[key].indexOf(value) == -1)) {
    value = GAME_SETTING_DEFAULTS[key];
  }

  localStorage.setItem(key, value);
  return value;
}

function normalizeAppearance(value) {
  return GAME_SETTING_VALUES.appearance.indexOf(value) == -1 ? GAME_SETTING_DEFAULTS.appearance : value;
}

function applyAppearance(value) {
  var appearance = normalizeAppearance(value);
  if (typeof document != "undefined" && document.documentElement) {
    document.documentElement.setAttribute("data-appearance", appearance);
  }
  return appearance;
}

function previewAppearance() {
  var selector = typeof document != "undefined" ? document.getElementById("s_appearance") : null;
  return applyAppearance(selector ? selector.value : readGameSetting("appearance"));
}

applyAppearance(readGameSetting("appearance"));

function computerTurnDelay() {
  return COMPUTER_PACE_DELAYS[readGameSetting("computerPace")];
}

function boardChaosCanRun(forcePreview) {
  if (boardChaosInProgress || winner.length > 0 || rescueBreakInProgress || moveResolutionPending) return false;
  if (!forcePreview && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  var fade = document.getElementById("fade");
  return !fade || fade.style.display != "block";
}

function triggerBoardChaos(randomFunction, forcePreview) {
  if (!boardChaosCanRun(forcePreview)) return false;
  var board = document.getElementById("inserttable");
  if (!board) return false;
  var random = randomFunction || Math.random;
  var directions = ["left", "right", "up", "down"];
  var direction = directions[Math.floor(random() * directions.length)];
  var progress = Math.min(1, Math.max(0, clicks / 24));
  var intensity = 1 + progress * 1.4;
  var distance = (14 + random() * 8) * intensity;
  var rotation = (1.1 + random() * .9) * intensity;
  boardChaosInProgress = true;
  board.classList.remove("fink_chaos_left", "fink_chaos_right", "fink_chaos_up", "fink_chaos_down", "fink_chaos_preview");
  void board.offsetWidth;
  board.style.setProperty("--fink-chaos-distance", distance.toFixed(1) + "px");
  board.style.setProperty("--fink-chaos-rotation", rotation.toFixed(2) + "deg");
  if (forcePreview) board.classList.add("fink_chaos_preview");
  board.classList.add("fink_chaos_" + direction);
  window.setTimeout(function() {
    board.classList.remove("fink_chaos_" + direction, "fink_chaos_preview");
    boardChaosInProgress = false;
    scheduleBoardChaos();
  }, BOARD_CHAOS_DURATION);
  return direction;
}

function scheduleBoardChaos() {
  if (boardChaosTimer != null) window.clearTimeout(boardChaosTimer);
  boardChaosTimer = window.setTimeout(function() {
    boardChaosTimer = null;
    if (!triggerBoardChaos()) scheduleBoardChaos();
  }, BOARD_CHAOS_MIN_INTERVAL + Math.floor(Math.random() * (BOARD_CHAOS_MAX_INTERVAL - BOARD_CHAOS_MIN_INTERVAL + 1)));
  return true;
}

function maybeTriggerBoardChaos() {
  return false;
}

function isHeroVsComputerPlayers(firstPlayer, secondPlayer) {
  return (firstPlayer != "computer1" && secondPlayer == "computer2") ||
    (firstPlayer == "computer1" && secondPlayer != "computer2");
}

function scheduleHeroChaosPreview(firstPlayer, secondPlayer) {
  if (!isHeroVsComputerPlayers(firstPlayer, secondPlayer)) return false;
  window.setTimeout(function() {
    triggerBoardChaos(function() { return .26; }, true);
  }, 900);
  return true;
}

function readAudioSetting(key, defaultValue, allowedValues) {
  var value = localStorage.getItem(key);
  if (allowedValues.indexOf(value) == -1) {
    value = defaultValue;
    localStorage.setItem(key, value);
  }
  return value;
}

function test(name) {
  if (test_array.indexOf(name) != -1){
    test_array.push(name);
    console.log("I am in : " + name); //DEBUG CODE
  } else  {
    test_array.splice(test_array.indexOf(name), 1);
    console.log("I am out of : " + name); //DEBUG CODE
  }  
}

function startgame() {
  test("startgame");
  var query = window.location.search;
  var firstJourneyVisit = query.indexOf("journey=1") == -1 && query.indexOf("classic=1") == -1 && query.indexOf("hero=journey") == -1;
  //console.log("this is the landing page.");
    $(window).resize(function(){ /* console.log("redrawing"); */ });
    
    holdscores();
    drawboard();
    loadDefault();
    migratePlayerProfiles();
    populateNarrativeCopy();
    restoreJourneyBattleRequest(query);
    var restoredJourneyBattle = typeof restoreJourneyBattleSnapshot == "function" && restoreJourneyBattleSnapshot();
    configureJourneyBattleScene();
    if (typeof hideJourneyStartControl == "function") hideJourneyStartControl();
    drawscores();
    if (typeof refreshFinkMonetizationTestStatus == "function") refreshFinkMonetizationTestStatus();
    var heroJourneyVisit = query.indexOf("hero=journey") != -1;
    if (firstJourneyVisit) showStartupPath();
    else if (heroJourneyVisit) requestHeroGate("journey");

    var scoreboardCloseControl = document.querySelector("#boards a");
    if (scoreboardCloseControl) {
      scoreboardCloseControl.onclick = function() {
        closeScoreboard();
        return false;
      };
    }

    startup_count = readGameSetting("settingEnable");
    var skipSettingsOnce = localStorage.getItem("skipSettingsOnce") == "true";
    localStorage.removeItem("skipSettingsOnce");
    var forceSettingsOnce = sessionStorage.getItem("finkOpenSettingsOnce") == "true";
    sessionStorage.removeItem("finkOpenSettingsOnce");
    var autoStartSingle = sessionStorage.getItem("finkAutoStartSingle") == "true";
    sessionStorage.removeItem("finkAutoStartSingle");
    if (!firstJourneyVisit && !heroJourneyVisit && ((startup_count == "on" && !skipSettingsOnce) || forceSettingsOnce)) {
      //showPopup();
      startup();
    } 
    else { 
    }
    var score_count       = 0;
    set_playmode = readGameSetting("singleMulti");
    if (!restoredJourneyBattle && !firstJourneyVisit && !heroJourneyVisit && (set_playmode == "continuous" || set_playmode == "simulated" ||
        (set_playmode == "single" && autoStartSingle))) {
      $("#gofink_button1").click();
    } else {

    }
  test("startgame");
}

function configureJourneyBattleScene() {
  var scene = document.getElementById("journey-battle-scene");
  var page = document.getElementById("page-wrap");
  if (!scene || !page) return false;
  var active = localStorage.getItem("journeyBattleActive") == "true";
  if (!active) {
    scene.hidden = true;
    page.classList.remove("journey_battle_active");
    return false;
  }
  var state = typeof readJourneyState == "function" ? readJourneyState() : {zone: 0};
  var zone = Math.max(0, Math.min(9, parseInt(state.zone, 10) || 0));
  scene.hidden = false;
  scene.setAttribute("data-zone", String(zone));
  page.classList.add("journey_battle_active");
  return true;
}

function restoreJourneyBattleRequest(query) {
  if (String(query || window.location.search).indexOf("journey=1") == -1) return false;
  var journeyOwner = eligibleJourneyPlayerName();
  if (!journeyOwner) return false;
  localStorage.setItem(JOURNEY_ACTIVE_PLAYER_KEY, journeyOwner);
  localStorage.setItem("journeyBattleActive", "true");
  localStorage.setItem("singleMulti", "continuous");
  $("#s_singleMulti").val("continuous");
  return true;
}

function showStartupPath() {
  document.getElementById("startup-path").hidden = false;
  document.getElementById("fade").style.display = "block";
  var seen = localStorage.getItem("finkCinematicSeen") == "true";
  var returningHero = namedHeroProfiles().length > 0;
  document.getElementById("journey-path").textContent = returningHero ? "Continue Journey" : "Begin Journey";
  document.getElementById("startup-cinematic").hidden = seen || returningHero;
  document.getElementById("startup-path-choice").hidden = !seen && !returningHero;
  document.getElementById(seen || returningHero ? "journey-path" : "begin-journey-path").focus();
  return true;
}

var startupCinematicTimer = null;
var startupCinematicReplay = false;

function showStartupChoice() {
  if (startupCinematicTimer != null) window.clearTimeout(startupCinematicTimer);
  startupCinematicTimer = null;
  localStorage.setItem("finkCinematicSeen", "true");
  document.getElementById("startup-cinematic").hidden = true;
  document.getElementById("startup-path-choice").hidden = false;
  document.getElementById("journey-path").textContent = namedHeroProfiles().length ? "Continue Journey" : "Begin Journey";
  document.getElementById("journey-path").focus();
  return true;
}

function skipStartupIntro() {
  if (startupCinematicTimer != null) window.clearTimeout(startupCinematicTimer);
  clearStartupReadAlongTimers();
  if (typeof speechSynthesis != "undefined") speechSynthesis.cancel();
  showDefault();
  openSettingsChild('help');
  return true;
}

function playIntroScene() {
  if (startupCinematicTimer != null) window.clearTimeout(startupCinematicTimer);
  clearStartupReadAlongTimers();
  if (typeof speechSynthesis != "undefined") speechSynthesis.cancel();
  startupCinematicReplay = true;
  closeSettingsChild("help");
  var settings = document.getElementById("light");
  if (settings) settings.style.display = "none";
  var about = document.getElementById("help");
  if (about) about.style.display = "none";
  setSettingsChildBlocked(false);
  document.getElementById("fade").style.display = "block";
  document.getElementById("startup-path").hidden = false;
  document.getElementById("startup-cinematic").hidden = false;
  document.getElementById("startup-path-choice").hidden = true;
  var cinematic = document.getElementById("startup-cinematic");
  cinematic.classList.remove("cinematic_playing", "cinematic_narrating");
  cinematic.querySelector(".cinematic_gateway").hidden = true;
  cinematic.querySelector(".cinematic_briefing").hidden = true;
  return startStartupCinematic();
}

var STARTUP_NARRATION_TEXT = "Quiet Village was once connected. Then the Finks came—breaking roads, scattering neighbours, and leaving fire in their wake. Rebuild the first link. Bring the village home.";
var STARTUP_NARRATION_TIMINGS = [0, 230, 460, 690, 920, 1190, 1420, 1650, 1920, 2190, 2460, 2730, 3000, 3230, 3460, 3690, 3920, 4150, 4380, 4690, 4920, 5150, 5380, 5650, 5880, 6110];
var FULL_JOURNEY_STORY = [
  "Once upon a perfectly connected realm, every road led somewhere useful, every bridge behaved itself, and even the village gossip had reliable links.",
  "Then the Finks arrived.",
  "Nobody knows why they broke the realm’s links. Some blame ancient magic. Others blame poor Wi-Fi. Either way, ten lands are disconnected, monsters are sitting where roads ought to be, and the royal repair team has gone for lunch.",
  "That leaves you.",
  "Rebuild the links, outthink the Finkputer, rescue the realm—and try not to become the weakest link."
];
var startupReadAlongTimers = [];
var startupNarrationBoundarySeen = false;

function populateNarrativeCopy() {
  var story = document.getElementById("about-story-copy");
  if (story && !story.children.length) FULL_JOURNEY_STORY.forEach(function(paragraph) {
    var copy = document.createElement("p");
    copy.textContent = paragraph;
    story.appendChild(copy);
  });
  renderStartupReadAlong();
}

function renderStartupReadAlong() {
  var transcript = document.getElementById("cinematic-read-along");
  if (!transcript) return [];
  transcript.innerHTML = "";
  return STARTUP_NARRATION_TEXT.match(/\S+/g).map(function(word, index, words) {
    var span = document.createElement("span");
    span.textContent = word + (index < words.length - 1 ? " " : "");
    transcript.appendChild(span);
    return span;
  });
}

function clearStartupReadAlongTimers() {
  startupReadAlongTimers.forEach(function(timer) { window.clearTimeout(timer); });
  startupReadAlongTimers = [];
}

function highlightStartupWord(index) {
  var words = document.querySelectorAll("#cinematic-read-along span");
  Array.prototype.forEach.call(words, function(word, wordIndex) {
    word.classList.toggle("spoken", wordIndex < index);
    word.classList.toggle("speaking", wordIndex == index);
  });
}

function scheduleStartupReadAlong() {
  clearStartupReadAlongTimers();
  renderStartupReadAlong();
  var timingScale = 1 / .78;
  STARTUP_NARRATION_TIMINGS.forEach(function(delay, index) {
    startupReadAlongTimers.push(window.setTimeout(function() {
      if (!startupNarrationBoundarySeen) highlightStartupWord(index);
    }, Math.round(delay * timingScale)));
  });
  startupReadAlongTimers.push(window.setTimeout(function() {
    if (startupNarrationBoundarySeen) return;
    highlightStartupWord(STARTUP_NARRATION_TIMINGS.length);
    document.getElementById("cinematic-narration-status").textContent = "Narration complete";
  }, Math.round(6600 * timingScale)));
}

function preferredNarrationVoice(voices) {
  var available = Array.prototype.slice.call(voices || []);
  var english = available.filter(function(voice) { return /^en(?:-|_)/i.test(voice.lang || ""); });
  var american = english.filter(function(voice) { return /^en(?:-|_)us/i.test(voice.lang || ""); });
  var maleName = /male|man|earl|daniel|alex|david|mark|james|george|google us english male|microsoft david/i;
  return american.filter(function(voice) { return maleName.test(voice.name || ""); })[0] || american[0] || english.filter(function(voice) { return maleName.test(voice.name || ""); })[0] || english[0] || available[0] || null;
}

function speakNarration(text, voices, onBoundary, onEnd, onError) {
  var narration = new SpeechSynthesisUtterance(text);
  var voice = preferredNarrationVoice(voices);
  narration.rate = .78;
  narration.pitch = .78;
  narration.volume = 1;
  if (voice) {
    narration.voice = voice;
    narration.lang = voice.lang;
  } else {
    narration.lang = "en-US";
  }
  if (onBoundary) narration.onboundary = onBoundary;
  if (onEnd) narration.onend = onEnd;
  if (onError) narration.onerror = onError;
  speechSynthesis.cancel();
  if (speechSynthesis.resume) speechSynthesis.resume();
  speechSynthesis.speak(narration);
}

function narrateText(text, onBoundary, onEnd, onError) {
  if (localStorage.getItem("mute") == "true" || typeof speechSynthesis == "undefined") return false;
  try {
    var voices = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
    if (voices.length || !speechSynthesis.addEventListener) {
      speakNarration(text, voices, onBoundary, onEnd, onError);
      return true;
    }
    var spoken = false;
    var speakWhenReady = function() {
      if (spoken) return;
      spoken = true;
      speechSynthesis.removeEventListener("voiceschanged", speakWhenReady);
      speakNarration(text, speechSynthesis.getVoices(), onBoundary, onEnd, onError);
    };
    speechSynthesis.addEventListener("voiceschanged", speakWhenReady);
    window.setTimeout(speakWhenReady, 1200);
    return true;
  } catch (error) { return false; }
}

function startupBoundaryWordIndex(characterIndex) {
  var words = STARTUP_NARRATION_TEXT.match(/\S+/g);
  var offset = 0;
  for (var index = 0; index < words.length; index++) {
    offset = STARTUP_NARRATION_TEXT.indexOf(words[index], offset);
    if (characterIndex <= offset + words[index].length) return index;
    offset += words[index].length;
  }
  return words.length - 1;
}

function narrateStartupBriefing() {
  startupNarrationBoundarySeen = false;
  scheduleStartupReadAlong();
  var status = document.getElementById("cinematic-narration-status");
  status.textContent = "Narrating…";
  var audible = narrateText(STARTUP_NARRATION_TEXT, function(event) {
    if (event.name == "word" || typeof event.charIndex == "number") {
      startupNarrationBoundarySeen = true;
      clearStartupReadAlongTimers();
      highlightStartupWord(startupBoundaryWordIndex(event.charIndex));
    }
  }, function() { clearStartupReadAlongTimers(); highlightStartupWord(STARTUP_NARRATION_TIMINGS.length); status.textContent = "Narration complete"; }, function() { status.textContent = "Audio unavailable · read along below"; });
  if (!audible) status.textContent = "Audio unavailable · read along below";
  return audible;
}

function replayStartupNarration() {
  if (startupCinematicTimer != null) window.clearTimeout(startupCinematicTimer);
  narrateStartupBriefing();
  startupCinematicTimer = window.setTimeout(showFirstBattleSetup, 12000);
  return true;
}

function narrateAboutStory() {
  var status = document.getElementById("about-story-status");
  status.textContent = "Narrating…";
  var audible = narrateText(FULL_JOURNEY_STORY.join(" "), null, function() { status.textContent = "Narration complete"; }, function() { status.textContent = "Narration unavailable · story remains readable"; });
  if (!audible) status.textContent = "Narration unavailable · story remains readable";
  return audible;
}

function startStartupCinematic() {
  var cinematic = document.getElementById("startup-cinematic");
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  cinematic.classList.add("cinematic_playing");
  cinematic.querySelector(".cinematic_gateway").hidden = true;
  startupCinematicTimer = window.setTimeout(function() {
    cinematic.classList.add("cinematic_narrating");
    cinematic.querySelector(".cinematic_briefing").hidden = false;
    narrateStartupBriefing();
    startupCinematicTimer = window.setTimeout(showFirstBattleSetup, 12000);
  }, reduced ? 500 : 5000);
  return true;
}

function showFirstBattleSetup() {
  if (startupCinematicTimer != null) window.clearTimeout(startupCinematicTimer);
  startupCinematicTimer = null;
  clearStartupReadAlongTimers();
  if (startupCinematicReplay) {
    startupCinematicReplay = false;
    document.getElementById("startup-path").hidden = true;
    document.getElementById("fade").style.display = "none";
    openSettings();
    openSettingsChild("help");
    return true;
  }
  localStorage.setItem("finkCinematicSeen", "true");
  sessionStorage.setItem("finkJourneyStoryAwaitingHero", "true");
  document.getElementById("startup-path").hidden = true;
  return requestHeroGate("first-battle");
}

function chooseJourneyPath() {
  var heroes = namedHeroProfiles();
  if (!heroes.length) {
    document.getElementById("startup-path").hidden = true;
    return requestHeroGate("journey");
  }
  if (!eligibleJourneyPlayerName()) {
    var activeName = localStorage.getItem(JOURNEY_ACTIVE_PLAYER_KEY);
    var activeHero = heroes.filter(function(hero) { return profileId(hero.name) == profileId(activeName); })[0];
    configureHeroVsComputer((activeHero || heroes[0]).name);
  }
  window.location.href = "journey.html";
  return true;
}

function chooseQuickPlay() {
  window.location.href = "index.html?classic=1";
  return true;
}

function onClick(elem) {
  test("onClick");
  if (rescueBreakInProgress || moveResolutionPending) return;
  console.log('Im in onclick, and Winner is:'+ winner);
  if ((winner == "red") || (winner == "yellow") || (winner == "draw")) {
    return;
  } else if (winner == "") {
    theclass = $(elem).attr("class");
    theid   = $(elem).attr("id");
    $("#gamesplay").toggle().hide();

    if (theclass.indexOf("blocked") >= 0) {
      attemptHumanRescueUnlock(theid);
      return;
    }
  
    if( theclass.indexOf('enabled') >= 0){
        journeyBattleLastProgressAt = Date.now();
        clicks += 1;
        var datax = $(elem).attr("data-x");
        var datay = $(elem).attr("data-y");
        var coord = datax+"-"+datay;
  
        var placedColor = "red";
        if ((clicks + startingMoveOffset) % 2 == 0) {
            placedColor = "yellow";
            $("#"+datax+"-"+datay).addClass("yellow");
            playblip(); 
            yellowPlayed.push(coord);
            yellowPlayed.sort();
            //document.getElementById("nextplayer").innerHTML = "RED's turn";
            
            document.getElementById("nextplayer").innerHTML = displayRED;
            
        }else{
            $("#"+datax+"-"+datay).addClass("red");
            playblip();
            redPlayed.push(coord);
            redPlayed.sort();
            //document.getElementById("nextplayer").innerHTML  = "YELLOW's turn";
            
            document.getElementById("nextplayer").innerHTML = displayYELLOW;
         }
         $("#"+datax+"-"+datay).addClass("clicked").removeClass("enabled");
         markLastPlayedCell("#"+datax+"-"+datay);
         var placedCellId = theid;
         moveResolutionPending = true;
         window.setTimeout(function() {
           try {
             enableNeighbouringCells(datax, datay);
             calculateWinnerFromMove(placedCellId, placedColor);
             clickedVal = clicked; //this sends the clicks to winMove
           } finally {
             moveResolutionPending = false;
           }
           if (winner.length < 1) finishMoveTurn(placedColor);
         }, 0);
    }
  }

  test("onClick");
}

function reloadfink() {
  test("reloadfink");
  window.location.reload();
  test("reloadfink");
}

function openHardResetConfirmation() {
  var confirmation = document.getElementById("about-hard-reset-confirm");
  if (!confirmation) return false;
  confirmation.hidden = false;
  var eraseButton = confirmation.querySelector(".about_reset_confirm_button");
  if (eraseButton) eraseButton.focus();
  return false;
}

function cancelHardReset() {
  var confirmation = document.getElementById("about-hard-reset-confirm");
  if (confirmation) confirmation.hidden = true;
  var resetButton = document.getElementById("about-hard-reset");
  if (resetButton) resetButton.focus();
  return false;
}

function confirmHardReset() {
  localStorage.clear();
  sessionStorage.clear();
  window.location.reload();
  return true;
}

function clearScoreboardData() {
  localStorage.setItem("drawscores", JSON.stringify([]));
  localStorage.removeItem("finkPlayerProfiles");
  defaultScoreBoard = [];
  retrieveddrawscores = localStorage.getItem("drawscores");
}

function resetScoreboard() {
  var confirmation = document.getElementById("scoreboard-reset-confirm");
  confirmation.hidden = false;
  document.getElementById("confirm-scoreboard-reset").focus();
  return false;
}

function cancelScoreboardReset() {
  document.getElementById("scoreboard-reset-confirm").hidden = true;
  document.getElementById("reset-scoreboard").focus();
  return false;
}

function confirmScoreboardReset() {
  clearScoreboardData();
  $("#scores tr:gt(0)").remove();
  drawscores();
  document.getElementById("scoreboard-reset-confirm").hidden = true;
  document.getElementById("reset-scoreboard").focus();
  return true;
}

function holdscores() {
  test("holdscores");
  var temp1 = localStorage.getItem("player_score1");
  var temp2 = localStorage.getItem("player_score2");
  var score1 = parseInt(temp1, 10);
  var score2 = parseInt(temp2, 10);
  if (!isFinite(score1) || score1 < 0) score1 = 0;
  if (!isFinite(score2) || score2 < 0) score2 = 0;
  localStorage.setItem("player_score1", String(score1));
  localStorage.setItem("player_score2", String(score2));
  document.getElementById("fink_player1_score").innerHTML = String(score1);
  document.getElementById("fink_player2_score").innerHTML = String(score2);
    test("holdscores");
}

//THIS CODE IS TO GET THE LIST OF WINNERS FROM PLAYER PROFILES (THE AUTHORITATIVE STORE) AND
//THE LEGACY DRAWSCORES BOARD SO THAT IT CAN BE APPENDED TO THE PLAYER DROP DOWN LIST IN SETTINGS
function appendPlayerList() {
  test("appendPlayerList");
    select1 = document.getElementById('s_player1');
    select2 = document.getElementById('s_player2');
    if (select1 && select2) {
      while (select1.options.length > 2) select1.remove(2);
      while (select2.options.length > 2) select2.remove(2);
    }
    listplay = [];
    var addedPlayerIds = {};
    function addPlayerOption(name) {
      if (!isNamedHumanPlayer(name)) return;
      var id = profileId(name);
      if (addedPlayerIds[id]) return;
      addedPlayerIds[id] = true;
      listplay.push(name);
      if (!select1 || !select2) return;
      var opt1 = document.createElement('option');
      var opt2 = document.createElement('option');
      opt1.value = name;
      opt2.value = name;
      opt1.innerHTML = name;
      opt2.innerHTML = name;
      select1.appendChild(opt1);
      select2.appendChild(opt2);
    }
    // Player profiles are the source of truth for who can be selected; a name
    // that exists only here (e.g. a Journey hero with no Classic-mode win yet)
    // must still get a matching <option>, or saveSettingsChange() will read
    // back whatever the select defaulted to and silently overwrite the saved
    // player1/player2 identity.
    var profiles = typeof readPlayerProfiles == "function" ? readPlayerProfiles() : null;
    if (profiles && profiles.players) {
      for (var id in profiles.players) {
        if (profiles.players.hasOwnProperty(id)) addPlayerOption(profiles.players[id].name);
      }
    }
    var temp100 = localStorage.getItem('drawscores');
    if (temp100 != null) {
        var temp101 = JSON.parse(temp100);
        for(x=0; x<temp101.length; x++) {
          addPlayerOption(temp101[x]['name']);
        }
    }
    //console.log(listplay);
  test("appendPlayerList");
}

function showDefault() {
  test("showDefault");
    var settings_player1_temp     = $('#s_player1').val();
    var settings_player2_temp     = $('#s_player2').val();
    var settings_link_temp        = $('#s_fink').val();
    var settings_level_temp       = $('#s_level').val();
    var settings_computer_pace_temp = $('#s_computerPace').val();
    var settings_set_Enable_temp  = $('#s_settingEnable').val();
    var settings_appearance_temp  = normalizeAppearance($('#s_appearance').val());
    var selected_playmode_temp    = $('#s_singleMulti').val();
    if (selected_playmode_temp == "simulated") {
      settings_player1_temp = "computer1";
      settings_player2_temp = "computer2";
      $('#s_player1').val(settings_player1_temp);
      $('#s_player2').val(settings_player2_temp);
    }
    var settings_singleMulti_temp = requiredPlayMode(settings_player1_temp, settings_player2_temp, selected_playmode_temp);
    $('#s_singleMulti').val(settings_singleMulti_temp);
    localStorage.setItem("player1", settings_player1_temp);
    localStorage.setItem("player2", settings_player2_temp);
    localStorage.setItem("fink", settings_link_temp);
    localStorage.setItem("level", settings_level_temp);
    localStorage.setItem("computerPace", settings_computer_pace_temp);
    localStorage.setItem("settingEnable", settings_set_Enable_temp);
    localStorage.setItem("appearance", settings_appearance_temp);
    localStorage.setItem("singleMulti", settings_singleMulti_temp);
    updateJourneyMapAvailability(settings_singleMulti_temp);
    if (typeof updateRescueTokenDisplay == "function") updateRescueTokenDisplay("settings-mode-change");
    $("#player1").text($('#s_player1 option[value!=""]:selected').html());
    $("#player2").text($('#s_player2 option[value!=""]:selected').html());
    if (typeof clearPlayerLoadingState == "function") clearPlayerLoadingState();
    $("#fink").text($('#s_fink option[value!=""]:selected').html());
    $("#level").text($('#s_level option[value!=""]:selected').html());
  test("showDefault");
}

function saveSettingsChange() {
  var previousMatch = {
    player1: localStorage.getItem("player1"),
    player2: localStorage.getItem("player2"),
    mode: localStorage.getItem("singleMulti")
  };
  showDefault();
  resetActiveMatchForSettingsChange(previousMatch);
  return true;
}

function resetActiveMatchForSettingsChange(previousMatch) {
  if (!previousMatch || localStorage.getItem("journeyBattleActive") == "true") return false;
  var matchChanged = previousMatch.player1 != localStorage.getItem("player1") ||
    previousMatch.player2 != localStorage.getItem("player2") ||
    previousMatch.mode != localStorage.getItem("singleMulti");
  var activeBoard = typeof document !== "undefined" &&
    document.querySelector("#inserttable .cells.enabled") &&
    (typeof winner === "undefined" || winner.length < 1);
  if (!matchChanged) return false;
  if (activeBoard && typeof savePausedMatch === "function") savePausedMatch(previousMatch);
  if (activeBoard && typeof resetAutomatedRoundState === "function") resetAutomatedRoundState();
  var selectedMatch = {
    player1: localStorage.getItem("player1"),
    player2: localStorage.getItem("player2"),
    mode: localStorage.getItem("singleMulti")
  };
  if (typeof hasPausedMatch === "function" && hasPausedMatch(selectedMatch)) {
    requestPausedMatchDecision(selectedMatch);
    return true;
  }
  if (activeBoard) {
    // A new matchup must never inherit the previous computer turn or board.
    // Keep the same Continuous level; changing players is not an earned advance.
    localStorage.setItem("repeatContinuousLevelOnce", "true");
    playSingleMulti();
  }
  return true;
}

function saveAppearanceChange() {
  var appearance = normalizeAppearance($('#s_appearance').val());
  localStorage.setItem("appearance", appearance);
  applyAppearance(appearance);
  showDefault();
  return true;
}

function requiredPlayMode(firstPlayer, secondPlayer, selectedMode) {
  return selectedMode == "simulated" || (firstPlayer == "computer1" && secondPlayer == "computer2") ? "simulated" : selectedMode;
}

function updateJourneyMapAvailability(playMode) {
  var journeyBattle = localStorage.getItem("journeyBattleActive") == "true";
  var unavailable = playMode == "simulated" || (playMode == "continuous" && !journeyBattle);
  var controls = [document.getElementById("game-journey-button"), document.getElementById("journey-map")];
  for (var index = 0; index < controls.length; index++) {
    if (!controls[index]) continue;
    controls[index].hidden = unavailable;
    controls[index].disabled = unavailable;
    if (!unavailable && controls[index].id == "game-journey-button") {
      controls[index].setAttribute("aria-label", journeyBattle ? "Pause battle and view Journey map" : "Return to Journey map");
      var label = controls[index].querySelector("small");
      if (label) label.textContent = journeyBattle ? "Pause / map" : "Journey map";
    }
  }
  return !unavailable;
}

function selectSimulatedPlay() {
  var selectedMode = $('#s_singleMulti').val();
  updateJourneyMapAvailability(selectedMode);
  if (selectedMode != "simulated") return false;
  $('#s_player1').val("computer1");
  $('#s_player2').val("computer2");
  return true;
}

function choosePlayPath(path) {
  if (path == "hero") {
    var heroes = typeof namedHeroProfiles == "function" ? namedHeroProfiles() : [];
    if (!heroes.length) return requestHeroGate("settings");
    var activeName = eligibleJourneyPlayerName() || localStorage.getItem(JOURNEY_ACTIVE_PLAYER_KEY);
    var selectedHero = heroes.filter(function(hero) { return profileId(hero.name) == profileId(activeName); })[0] || heroes[0];
    configureHeroVsComputer(selectedHero.name);
    selectSimulatedPlay();
    return true;
  }
  if (path == "friend") {
    $('#s_player1').val("player1");
    $('#s_player2').val("player2");
    $('#s_singleMulti').val("single");
  } else if (path == "watch") {
    $('#s_player1').val("computer1");
    $('#s_player2').val("computer2");
    $('#s_singleMulti').val("simulated");
  }
  selectSimulatedPlay();
  return true;
}

function closeSettings() {
  // Settings are staged until Close.  The guard keeps this utility safe for
  // lightweight dialogs and test contexts that do not include the form.
  if (typeof $ == "function" && document.getElementById("s_player1")) saveSettingsChange();
  var pausedMatchDialog = document.getElementById("paused-match-confirm");
  if (pausedMatchDialog && !pausedMatchDialog.hidden) return true;
  document.getElementById('light').style.display = 'none';
  resumeComputerVsComputerLoop();
  if (settingsOpenedFromPostGame) {
    settingsOpenedFromPostGame = false;
    document.getElementById('saveWinner').style.display = 'block';
    document.getElementById('fade').style.display = 'block';
    return true;
  }
  document.getElementById('fade').style.display = 'none';
  return true;
}

function setSettingsChildBlocked(blocked) {
  var settingsPanel = document.getElementById("light");
  if (!settingsPanel) return;
  if (settingsPanel.classList) settingsPanel.classList.toggle("settings_child_open", blocked);
  settingsPanel.inert = blocked;
  if (blocked) settingsPanel.setAttribute && settingsPanel.setAttribute("aria-hidden", "true");
  else settingsPanel.removeAttribute && settingsPanel.removeAttribute("aria-hidden");
}

function openSettingsChild(panelId) {
  var panel = document.getElementById(panelId);
  var settingsPanel = document.getElementById("light");
  if (!panel) return false;
  if (panelId == "boards") drawscores();
  activeSettingsChild = settingsPanel && settingsPanel.style.display == "block" ? panelId : null;
  settingsChildReturnFocus = typeof document.activeElement != "undefined" ? document.activeElement : null;
  setSettingsChildBlocked(activeSettingsChild != null);
  panel.style.display = "block";
  document.getElementById("fade").style.display = "block";
  var closeControl = panel.querySelector && panel.querySelector(".dialog_close");
  if (closeControl && closeControl.focus) closeControl.focus();
  return true;
}

function closeSettingsChild(panelId) {
  var panel = document.getElementById(panelId);
  if (panel) panel.style.display = "none";
  if (activeSettingsChild == panelId) {
    activeSettingsChild = null;
    setSettingsChildBlocked(false);
    if (settingsChildReturnFocus && settingsChildReturnFocus.focus) settingsChildReturnFocus.focus();
    settingsChildReturnFocus = null;
  }
  return true;
}

function renderVictoryWall() {
  var reels = document.getElementById("victory-wall-reels");
  if (!reels || typeof readPlayerProfiles != "function") return false;
  reels.innerHTML = "";
  var heroes = typeof namedHeroProfiles == "function" ? namedHeroProfiles().filter(function(profile) { return (profile.journeyWins || 0) > 0; }) : [];
  var players = {};
  heroes.forEach(function(profile) { players[profileId(profile.name)] = profile; });
  var names = Object.keys(players);
  if (!names.length) {
    reels.textContent = "Complete a mission to create your first victory reel.";
    return true;
  }
  names.sort(function(a, b) { return String(players[a].name || a).localeCompare(String(players[b].name || b)); });
  names.forEach(function(id) {
    var profile = players[id];
    var missions = profile.journeyWins || 0;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "victory_reel";
    button.setAttribute("aria-label", "Play " + (profile.name || id) + " victory reel");
    button.onclick = function() { playVictoryReel(profile.name || id); };
    button.innerHTML = "<strong></strong><small></small>";
    button.querySelector("strong").textContent = profile.name || id;
    button.querySelector("small").textContent = missions + (missions == 1 ? " mission victory" : " mission victories");
    reels.appendChild(button);
  });
  return true;
}

function openVictoryWall() {
  closeSettingsChild("help");
  renderVictoryWall();
  return openSettingsChild("victory-wall");
}

function playVictoryReel(playerName) {
  var profile = typeof readPlayerProfiles == "function" ? readPlayerProfiles().players[profileId(playerName)] : null;
  var count = profile ? (profile.journeyWins || 0) : 0;
  var message = count ? playerName + "'s reel will show " + count + " mission " + (count == 1 ? "victory" : "victories") + " in sequence." : playerName + " has no completed mission reels yet.";
  var status = document.getElementById("victory-wall-status");
  if (status) status.textContent = message;
  return message;
}

function openSettings() {
  suspendComputerVsComputerLoop();
  if (localStorage.getItem("journeyBattleActive") == "true" && typeof saveJourneyBattleSnapshot == "function" && isJourneyBattleMode(localStorage.getItem("singleMulti"))) {
    saveJourneyBattleSnapshot();
  }
  loadDefault();
  document.getElementById('light').style.display = 'block';
  document.getElementById('fade').style.display = 'block';
}

function loadDefault() {
  test("loadDefault");
  appendPlayerList();
  //showDefault();
  var temp3 = readGameSetting("player1");
  var temp4 = readGameSetting("player2");
  var temp5 = readGameSetting("fink");
  var temp6 = readGameSetting("level");
  var temp7 = readGameSetting("computerPace");
  var temp8 = readGameSetting("settingEnable");
  var temp9 = readGameSetting("singleMulti");
  var temp10 = readGameSetting("appearance");

  $("#s_player1").val(temp3);
  $("#s_player2").val(temp4);
  $("#s_fink").val(temp5);
  $("#s_level").val(temp6);
  $("#s_computerPace").val(temp7);
  $("#s_settingEnable").val(temp8);
  $("#s_singleMulti").val(temp9);
  $("#s_appearance").val(temp10);
  applyAppearance(temp10);
  updateJourneyMapAvailability(temp9);
  $("#player1").text($('#s_player1 option[value!=""]:selected').html());
  $("#player2").text($('#s_player2 option[value!=""]:selected').html());
  if (typeof clearPlayerLoadingState == "function") clearPlayerLoadingState();
  $("#fink").text($('#s_fink option[value!=""]:selected').html());
  $("#level").text($('#s_level option[value!=""]:selected').html());
  test("loadDefault");
}

//THIS IS THE FIRST SCRIPT TO RUN TO MANAGE THE STARTUP SPLASH SCREEN
function showPopup() {
  test("showPopup");  
  document.getElementById('frontPage').style.display='block';
  document.getElementById('fade').style.display='block';
  setTimeout(function(){
  document.getElementById('frontPage').style.display='none';
  document.getElementById('fade').style.display='block';
  },1000);
  test("showPopup");  
}

function startup() {
  test("startup");
  openSettings();
  test("startup");
}

function enableMute() {
    aud1.muted = true;
    aud2.muted = true;
    aud3.muted = true;
    aud4.muted = true;
//    aud5.muted = true;
    aud6.muted = true;
    if (aud7) aud7.muted = true;
    if (aud8) aud8.muted = true;
    if (aud9) aud9.muted = true;
    if (aud10) aud10.muted = true;
    if (aud11) aud11.muted = true;
}
function disableMute() {
    aud1.muted = false;
    aud2.muted = false;
    aud3.muted = false;
    aud4.muted = false;
//    aud5.muted = false;
    aud6.muted = false;
    if (aud7) aud7.muted = false;
    if (aud8) aud8.muted = false;
    if (aud9) aud9.muted = false;
    if (aud10) aud10.muted = false;
    if (aud11) aud11.muted = false;
}
function updateVolumeIndicators() {
    var lowBtn = document.getElementById("audio-vol-low");
    var highBtn = document.getElementById("audio-vol-high");
    if (!lowBtn || !highBtn) return;
    lowBtn.classList.remove("audio_volume_active");
    highBtn.classList.remove("audio_volume_active");
    var vol = readAudioSetting("vol", "0.2", ["0.2", "1.0"]);
    if (vol === "1.0") {
        highBtn.classList.add("audio_volume_active");
    } else {
        lowBtn.classList.add("audio_volume_active");
    }
}
function setAudioPlaybackRate(battleNumber) {
    var minRate = 0.7;
    var maxRate = 1.8;
    var maxBattle = 24;
    var progress = Math.max(0, Math.min(1, (battleNumber - 1) / (maxBattle - 1)));
    var playbackRate = minRate + (maxRate - minRate) * progress;
    if (aud1) aud1.playbackRate = playbackRate;
    if (aud2) aud2.playbackRate = playbackRate;
    if (aud3) aud3.playbackRate = playbackRate;
    if (aud4) aud4.playbackRate = playbackRate;
    if (aud6) aud6.playbackRate = playbackRate;
}
function suspendGameAudio() {
    try {
        if (aud1) { aud1.pause(); try { aud1.currentTime = 0; } catch(e) {} }
        if (aud2) { aud2.pause(); try { aud2.currentTime = 0; } catch(e) {} }
        if (aud3) { aud3.pause(); try { aud3.currentTime = 0; } catch(e) {} }
        if (aud4) { aud4.pause(); try { aud4.currentTime = 0; } catch(e) {} }
        if (aud6) { aud6.pause(); try { aud6.currentTime = 0; } catch(e) {} }
    } catch(e) {
        test("suspendGameAudio error: " + e.message);
    }
}
function volumehigh() {
    aud1.volume = 1.0;
    aud2.volume = 1.0;
    aud3.volume = 1.0;
    aud4.volume = 1.0;
//    aud5.volume = 1.0;
    aud6.volume = 1.0;
    if (aud7) aud7.volume = 1.0;
    if (aud8) aud8.volume = 1.0;
    if (aud9) aud9.volume = 1.0;
    if (aud10) aud10.volume = 1.0;
    if (aud11) aud11.volume = 1.0;
}
function volumelow() {
    aud1.volume = 0.2;
    aud2.volume = 0.2;
    aud3.volume = 0.1;
    aud4.volume = 0.1;
//    aud5.volume = 0.2;
    aud6.volume = 0.1;
    if (aud7) aud7.volume = 0.2;
    if (aud8) aud8.volume = 0.2;
    if (aud9) aud9.volume = 0.1;
    if (aud10) aud10.volume = 0.1;
    if (aud11) aud11.volume = 0.1;
}
function playblip(){
  test("playblip");
  if (aud1) {
    try {
      var isMuted = localStorage.getItem("mute") == "true";
      aud1.currentTime = 0;
      aud1.muted = true;
      var playback = aud1.play();
      if (playback && typeof playback.then === "function") {
        playback.then(function() {
          aud1.muted = isMuted;
        }).catch(function() {
          aud1.muted = true;
        });
      }
      test("playblip");
      return playback;
    } catch(e) {
      test("playblip error: " + e.message);
    }
  }
}
function playTribalPercussion(){
  if (aud11) {
    try {
      var isMuted = localStorage.getItem("mute") == "true";
      aud11.currentTime = 0;
      aud11.loop = true;
      aud11.muted = true;
      var playback = aud11.play();
      if (playback && typeof playback.then === "function") {
        playback.then(function() {
          aud11.muted = isMuted;
          aud11.volume = 1.0;
        }).catch(function() {
          aud11.muted = true;
        });
      }
      return playback;
    } catch(e) {
      test("playTribalPercussion error: " + e.message);
    }
  }
}
function stopTribalPercussion(){
  if (aud11) {
    try {
      aud11.loop = false;
      aud11.pause();
    } catch(e) {}
  }
}
function playDrumrollTada(){
  if (aud7) {
    try {
      var isMuted = localStorage.getItem("mute") == "true";
      aud7.currentTime = 0;
      aud7.loop = false;
      aud7.muted = true;
      var playback = aud7.play();
      if (playback && typeof playback.then === "function") {
        playback.then(function() {
          aud7.muted = isMuted;
          aud7.volume = 1.0;
        }).catch(function() {
          aud7.muted = true;
        });
      }
      return playback;
    } catch(e) {
      test("playDrumrollTada error: " + e.message);
    }
  }
}
function playGrandDrumroll(){
  if (aud8) {
    try {
      var isMuted = localStorage.getItem("mute") == "true";
      aud8.currentTime = 0;
      aud8.loop = false;
      aud8.muted = true;
      var playback = aud8.play();
      if (playback && typeof playback.then === "function") {
        playback.then(function() {
          aud8.muted = isMuted;
          aud8.volume = 1.0;
        }).catch(function() {
          aud8.muted = true;
        });
      }
      return playback;
    } catch(e) {
      test("playGrandDrumroll error: " + e.message);
    }
  }
}

function playjump(){
  test("playjump");
  //var jump = new Audio('sound/jump.wav');
  //jump.play();
  aud2.currentTime = 0;
  var playback = aud2.play();
  test("playjump");
  return playback;
}

function playwinner(){
  test("playwinner");
  //var winner = new Audio('sound/supermegahappytimes1.wav');
  //winner.play();
  aud6.currentTime = 0;
  var playback = aud6.play();
  test("playwinner");
  return playback;
}

function resumeRoundAudio() {
  if (typeof aud4 == "undefined" || typeof aud6 == "undefined") return;
  aud6.pause();
  aud6.currentTime = 0;
  var muted = readAudioSetting("mute", "false", ["true", "false"]) == "true";
  if (muted) enableMute();
  else disableMute();
  if (!muted && aud4.paused) {
    var resume = aud4.play();
    if (resume && typeof resume.catch == "function") resume.catch(function() {});
  }
}

function setLocalstorageVolHigh() {
  localStorage.setItem("vol", "1.0" );
}

function setLocalstorageVolLow() {
  localStorage.setItem("vol", "0.2" );
}

function setLocalstorageMuteTrue() {
  localStorage.setItem("mute", true );
}
function setLocalstorageMuteFalse() {
  localStorage.setItem("mute", false );
}

function updateMuteButtonState() {
  if (typeof document === "undefined") return;
  var isMuted = localStorage.getItem("mute") == "true";
  var muteBtn = document.getElementById("mute-btn");
  var enableBtn = document.getElementById("enable-btn");
  if (muteBtn && enableBtn) {
    muteBtn.classList.toggle("audio_sound_active", isMuted);
    enableBtn.classList.toggle("audio_sound_active", !isMuted);
    muteBtn.setAttribute("aria-pressed", isMuted ? "true" : "false");
    enableBtn.setAttribute("aria-pressed", isMuted ? "false" : "true");
    if (isMuted) {
      muteBtn.style.opacity = "1";
      muteBtn.style.fontWeight = "bold";
      enableBtn.style.opacity = "0.6";
      enableBtn.style.fontWeight = "normal";
    } else {
      muteBtn.style.opacity = "0.6";
      muteBtn.style.fontWeight = "normal";
      enableBtn.style.opacity = "1";
      enableBtn.style.fontWeight = "bold";
    }
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", updateMuteButtonState);
}

/* This code blocks were intended to flash the winner when the game ends
var flag = true;
function changeColor (id1,id2,id3,id4) {
    if(flag==true)
    {
      document.getElementById("id1").style.background = "red";
      document.getElementById("id2").style.background = "red";
      document.getElementById("id3").style.background = "red";
      document.getElementById("id4").style.background = "red";
        flag=false;
    }
    else if (flag==false)
    {
      document.getElementById("id1").style.background = "blue";
      document.getElementById("id2").style.background = "blue";
      document.getElementById("id3").style.background = "blue";
      document.getElementById("id4").style.background = "blue";
    flag = true;
    }
}
*/
/*
function flashWinner(id1,id2,id3,id4){
  setInterval(function(){
    changeColor(id1);
    changeColor(id2);
    changeColor(id3);
    changeColor(id4);
  }, 1000);

}
*/
/*
$(function() {
    var on = false;
    window.setInterval(function() {
        on = !on;
        if (on) {
            $('.winner').addClass('blink')
        } else {
            $('.blink').removeClass('blink')
        }
    }, 2000);
});
*/
/*
function quitfink() {
	window.location.href = "index.html";
}
*/

function clearPlayerLoadingState() {
	$("#player1").removeAttr("data-loading").find(".player_loading").remove();
	$("#player2").removeAttr("data-loading").find(".player_loading").remove();
}

function playMissionMonsterRoar(){
	var audioEl = document.getElementById("monster_roar_sound");
	if (!audioEl) return;
	try {
		var isMuted = localStorage.getItem("mute") == "true";
		audioEl.currentTime = 0;
		audioEl.loop = false;
		audioEl.muted = true;
		var playback = audioEl.play();
		if (playback && typeof playback.then === "function") {
			playback.then(function() {
				audioEl.muted = isMuted;
				audioEl.volume = 1.0;
			}).catch(function() {
				audioEl.muted = true;
			});
		}
	} catch(e) {
		console.log("playMissionMonsterRoar: " + e.message);
	}
}

var journeyAmbientLoopTimer = null;

function playJourneyMonsterAmbient(){
	if (journeyAmbientLoopTimer) {
		return;
	}
	var playSequence = function() {
		if (aud10) {
			try {
				aud10.currentTime = 0;
				aud10.loop = false;
				aud10.onended = function() {
					if (aud9) {
						try {
							aud9.currentTime = 0;
							aud9.loop = false;
							aud9.onended = function() {
								journeyAmbientLoopTimer = setTimeout(playSequence, 1000);
							};
							aud9.play();
						} catch(e) {
							test("playJourneyMonsterAmbient roar error: " + e.message);
						}
					}
				};
				aud10.play();
			} catch(e) {
				test("playJourneyMonsterAmbient whisper error: " + e.message);
			}
		}
	};
	playSequence();
}

function stopJourneyMonsterAmbient(){
	if (journeyAmbientLoopTimer) {
		clearTimeout(journeyAmbientLoopTimer);
		journeyAmbientLoopTimer = null;
	}
	if (aud9) {
		try {
			aud9.pause();
			aud9.currentTime = 0;
		} catch(e) {
			test("stopJourneyMonsterAmbient roar error: " + e.message);
		}
	}
	if (aud10) {
		try {
			aud10.pause();
			aud10.currentTime = 0;
		} catch(e) {
			test("stopJourneyMonsterAmbient whisper error: " + e.message);
		}
	}
}
