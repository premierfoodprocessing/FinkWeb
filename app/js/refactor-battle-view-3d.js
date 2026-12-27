/* Shell-owned Journey battle — 3D board-scene presentation fork.
   Differs from refactor-battle-view.js only in presentation: the 9x9 grid
   stays flat and functional, the shell activates .fink_3d_board for the
   cinematic scene styling, and piece avatars render as upright standing
   pieces on their actual board cells. Game logic, session management, and
   victory-video wiring are unchanged from the original.
   Enabled at /refactor-app.html?board3d=1 ; falls back to flat 2D when the
   user prefers reduced motion. */
(function() {
  "use strict";

  var BOARD_ENGINE = "3d";
  var BOARD_MODE_KEY = "fink.journey.board-mode";

  function getBoardMode() {
    try {
      return localStorage.getItem(BOARD_MODE_KEY) === "3d" ? "3d" : "2d";
    } catch (error) {
      return "2d";
    }
  }

  function getRuntimeBoardMode() {
    return window.FinkJourneyBoardRuntimeMode || null;
  }

  function setRuntimeBoardMode(mode) {
    window.FinkJourneyBoardRuntimeMode = mode;
  }

  function isActiveBoardEngine() {
    var runtimeMode = getRuntimeBoardMode();
    return runtimeMode ? runtimeMode === BOARD_ENGINE : getBoardMode() === BOARD_ENGINE;
  }
  var core = window.FinkGameCore;
  var sessions = window.FinkMatchSession;
  var computer = window.FinkComputerEngine;
  var journeyStore = window.FinkJourneyStore;
  var heroStoreApi = window.FinkHeroStore;
  var runStore = window.FinkJourneyRunStore;
  var rescueTransaction = window.FinkRescueSpendTransaction;
  var battleStore = window.FinkJourneyBattleStore;
  var keyBalanceApi = window.FinkKeyBalanceStore;
  var profileStore = window.FinkProfileStore;
  var app = window.FinkRefactorShell;
  var chaosApi = window.FinkBoardChaos;
  var avatars = window.FinkAvatarPresenter;
  var shell = document.getElementById("refactor-app-shell");
  if (!core || !sessions || !computer || !journeyStore || !heroStoreApi || !runStore || !rescueTransaction || !battleStore || !keyBalanceApi || !profileStore || !app || !shell || !chaosApi) return;
  var board = shell.querySelector("#refactor-shell-board");
  var boardChaos = chaosApi.create(board);
  /* ---- 3D board-scene presentation gate ---- */
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var use3d = isActiveBoardEngine() && !reduced;
  if (use3d) board.classList.add("fink_3d_board");
  else board.classList.remove("fink_3d_board");
  var status = shell.querySelector("#refactor-shell-battle-status");
  var redPlayer = shell.querySelector("#refactor-shell-red-player");
  var yellowPlayer = shell.querySelector("#refactor-shell-yellow-player");
  var turn = shell.querySelector("#refactor-shell-turn");
  var links = shell.querySelector("#refactor-shell-links");
  var power = shell.querySelector("#refactor-shell-power");
  var speed = shell.querySelector("#refactor-shell-speed");
  var heading = shell.querySelector("#refactor-battle-heading");
  var start = shell.querySelector("#refactor-shell-start");
  var victoryVideo = shell.querySelector("#refactor-victory-video");
  var timer = null;
  var resultTimer = null;
  var victoryVideoDelayTimer = null;
  var resultPending = false;
  var journeySnapshot, journeyRun, battle, session;
  var victoryVideoActive = false;
  var heroVideoKeys = {"hero-01-blue": "hero-01", "hero-02-green": "hero-02", "hero-03-turquoise": "hero-03", "hero-04-red": "hero-04", "hero-05-redbeard": "hero-05"};
  var heroAppearanceIds = ["hero-01-blue", "hero-02-green", "hero-03-turquoise", "hero-04-red", "hero-05-redbeard"];
  var pendingRescue = null;
  var rescuePersistenceBlocked = false;
  var completionPersistenceFailure = "";
  var fireImp = "fire-imp", forestDemon = "forest-demon";
  var victoryVideoPairs = {
    "hero-01": {},
    "hero-02": {},
    "hero-03": {},
    "hero-04": {},
    "hero-05": {}
  };
  victoryVideoPairs["hero-01"]["fire-imp"] = {opening: "/videos/battles/hero-01-blue-vs-fire-imp-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-fire-imp-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-fire-imp-defeat.mp4"};
  victoryVideoPairs["hero-01"]["ice-dragon"] = {opening: "/videos/battles/hero-01-blue-vs-ice-dragon-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-ice-dragon-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-ice-dragon-defeat.mp4"};
  victoryVideoPairs["hero-01"]["forest-demon"] = {opening: "/videos/battles/hero-01-blue-vs-forest-demon-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-forest-demon-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-forest-demon-defeat.mp4"};
  victoryVideoPairs["hero-01"]["stone-brute"] = {opening: "/videos/battles/hero-01-blue-vs-stone-brute-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-stone-brute-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-stone-brute-defeat.mp4"};
  victoryVideoPairs["hero-01"]["spectral-flame"] = {opening: "/videos/battles/hero-01-blue-vs-spectral-flame-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-spectral-flame-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-spectral-flame-defeat.mp4"};
  victoryVideoPairs["hero-01"]["swamp-reaper"] = {opening: "/videos/battles/hero-01-blue-vs-swamp-reaper-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-swamp-reaper-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-swamp-reaper-defeat.mp4"};
  victoryVideoPairs["hero-01"]["volcanic-colossus"] = {opening: "/videos/battles/hero-01-blue-vs-volcanic-colossus-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-volcanic-colossus-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-volcanic-colossus-defeat.mp4"};
  victoryVideoPairs["hero-01"]["spider-demon"] = {opening: "/videos/battles/hero-01-blue-vs-spider-demon-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-spider-demon-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-spider-demon-defeat.mp4"};
  victoryVideoPairs["hero-01"]["crystal-serpent"] = {opening: "/videos/battles/hero-01-blue-vs-crystal-serpent-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-crystal-serpent-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-crystal-serpent-defeat.mp4"};
  victoryVideoPairs["hero-01"]["armoured-knight"] = {opening: "/videos/battles/hero-01-blue-vs-armoured-knight-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-armoured-knight-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-armoured-knight-defeat.mp4"};
  victoryVideoPairs["hero-01"]["shadow-wyrm"] = {opening: "/videos/battles/hero-01-blue-vs-shadow-wyrm-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-shadow-wyrm-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-shadow-wyrm-defeat.mp4", draw: "/videos/battles/hero-01-blue-vs-shadow-wyrm-draw.mp4"};
  victoryVideoPairs["hero-01"]["ember-golem"] = {opening: "/videos/battles/hero-01-blue-vs-ember-golem-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-ember-golem-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-ember-golem-defeat.mp4"};
  victoryVideoPairs["hero-01"]["moon-stalker"] = {opening: "/videos/battles/hero-01-blue-vs-moon-stalker-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-moon-stalker-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-moon-stalker-defeat.mp4", draw: "/videos/battles/hero-01-blue-vs-moon-stalker-draw.mp4"};
  victoryVideoPairs["hero-01"]["thorn-queen"] = {opening: "/videos/battles/hero-01-blue-vs-thorn-queen-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-thorn-queen-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-thorn-queen-defeat.mp4"};
  victoryVideoPairs["hero-01"]["void-titan"] = {opening: "/videos/battles/hero-01-blue-vs-void-titan-victory.mp4", finale: "/videos/battles/hero-01-blue-vs-void-titan-victory.mp4", defeat: "/videos/battles/hero-01-blue-vs-void-titan-defeat.mp4"};
  victoryVideoPairs["hero-02"]["fire-imp"] = {opening: "/videos/battles/hero-02-green-vs-fire-imp-victory.mp4", finale: "/videos/battles/hero-02-green-vs-fire-imp-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-fire-imp-defeat.mp4", draw: "/videos/battles/hero-02-green-vs-fire-imp-draw.mp4"};
  victoryVideoPairs["hero-02"]["ice-dragon"] = {opening: "/videos/battles/hero-02-green-vs-ice-dragon-victory.mp4", finale: "/videos/battles/hero-02-green-vs-ice-dragon-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-ice-dragon-defeat.mp4", draw: "/videos/battles/hero-02-green-vs-ice-dragon-draw.mp4"};
  victoryVideoPairs["hero-02"]["forest-demon"] = {opening: "/videos/battles/hero-02-green-vs-forest-demon-victory.mp4", finale: "/videos/battles/hero-02-green-vs-forest-demon-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-forest-demon-defeat.mp4"};
  victoryVideoPairs["hero-02"]["stone-brute"] = {opening: "/videos/battles/hero-02-green-vs-stone-brute-victory.mp4", finale: "/videos/battles/hero-02-green-vs-stone-brute-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-stone-brute-defeat.mp4"};
  victoryVideoPairs["hero-02"]["spectral-flame"] = {opening: "/videos/battles/hero-02-green-vs-spectral-flame-victory.mp4", finale: "/videos/battles/hero-02-green-vs-spectral-flame-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-spectral-flame-defeat.mp4", draw: "/videos/battles/hero-02-green-vs-spectral-flame-draw.mp4"};
  victoryVideoPairs["hero-02"]["swamp-reaper"] = {opening: "/videos/battles/hero-02-green-vs-swamp-reaper-victory.mp4", finale: "/videos/battles/hero-02-green-vs-swamp-reaper-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-swamp-reaper-defeat.mp4", draw: "/videos/battles/hero-02-green-vs-swamp-reaper-draw.mp4"};
  victoryVideoPairs["hero-02"]["volcanic-colossus"] = {opening: "/videos/battles/hero-02-green-vs-volcanic-colossus-victory.mp4", finale: "/videos/battles/hero-02-green-vs-volcanic-colossus-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-volcanic-colossus-defeat.mp4"};
  victoryVideoPairs["hero-02"]["spider-demon"] = {opening: "/videos/battles/hero-02-green-vs-spider-demon-victory.mp4", finale: "/videos/battles/hero-02-green-vs-spider-demon-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-spider-demon-defeat.mp4"};
  victoryVideoPairs["hero-02"]["crystal-serpent"] = {opening: "/videos/battles/hero-02-green-vs-crystal-serpent-victory.mp4", finale: "/videos/battles/hero-02-green-vs-crystal-serpent-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-crystal-serpent-defeat.mp4"};
  victoryVideoPairs["hero-02"]["armoured-knight"] = {opening: "/videos/battles/hero-02-green-vs-armoured-knight-victory.mp4", finale: "/videos/battles/hero-02-green-vs-armoured-knight-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-armoured-knight-defeat.mp4"};
  victoryVideoPairs["hero-02"]["shadow-wyrm"] = {opening: "/videos/battles/hero-02-green-vs-shadow-wyrm-victory.mp4", finale: "/videos/battles/hero-02-green-vs-shadow-wyrm-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-shadow-wyrm-defeat.mp4", draw: "/videos/battles/hero-02-green-vs-shadow-wyrm-draw.mp4"};
  victoryVideoPairs["hero-02"]["ember-golem"] = {opening: "/videos/battles/hero-02-green-vs-ember-golem-victory.mp4", finale: "/videos/battles/hero-02-green-vs-ember-golem-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-ember-golem-defeat.mp4"};
  victoryVideoPairs["hero-02"]["moon-stalker"] = {opening: "/videos/battles/hero-02-green-vs-moon-stalker-victory.mp4", finale: "/videos/battles/hero-02-green-vs-moon-stalker-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-moon-stalker-defeat.mp4"};
  victoryVideoPairs["hero-02"]["thorn-queen"] = {opening: "/videos/battles/hero-02-green-vs-thorn-queen-victory.mp4", finale: "/videos/battles/hero-02-green-vs-thorn-queen-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-thorn-queen-defeat.mp4"};
  victoryVideoPairs["hero-02"]["void-titan"] = {opening: "/videos/battles/hero-02-green-vs-void-titan-victory.mp4", finale: "/videos/battles/hero-02-green-vs-void-titan-victory.mp4", defeat: "/videos/battles/hero-02-green-vs-void-titan-defeat.mp4", draw: "/videos/battles/hero-02-green-vs-void-titan-draw.mp4"};
  victoryVideoPairs["hero-03"]["fire-imp"] = {opening: "/videos/battles/hero-03-turquoise-vs-fire-imp-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-fire-imp-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-fire-imp-defeat.mp4", draw: "/videos/battles/hero-03-turquoise-vs-fire-imp-draw.mp4"};
  victoryVideoPairs["hero-03"]["ice-dragon"] = {opening: "/videos/battles/hero-03-turquoise-vs-ice-dragon-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-ice-dragon-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-ice-dragon-defeat.mp4"};
  victoryVideoPairs["hero-03"]["forest-demon"] = {opening: "/videos/battles/hero-03-turquoise-vs-forest-demon-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-forest-demon-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-forest-demon-defeat.mp4"};
  victoryVideoPairs["hero-03"]["stone-brute"] = {opening: "/videos/battles/hero-03-turquoise-vs-stone-brute-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-stone-brute-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-stone-brute-defeat.mp4"};
  victoryVideoPairs["hero-03"]["spectral-flame"] = {opening: "/videos/battles/hero-03-turquoise-vs-spectral-flame-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-spectral-flame-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-spectral-flame-defeat.mp4"};
  victoryVideoPairs["hero-03"]["swamp-reaper"] = {opening: "/videos/battles/hero-03-turquoise-vs-swamp-reaper-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-swamp-reaper-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-swamp-reaper-defeat.mp4"};
  victoryVideoPairs["hero-03"]["volcanic-colossus"] = {opening: "/videos/battles/hero-03-turquoise-vs-volcanic-colossus-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-volcanic-colossus-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-volcanic-colossus-defeat.mp4"};
  victoryVideoPairs["hero-03"]["spider-demon"] = {opening: "/videos/battles/hero-03-turquoise-vs-spider-demon-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-spider-demon-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-spider-demon-defeat.mp4"};
  victoryVideoPairs["hero-03"]["crystal-serpent"] = {opening: "/videos/battles/hero-03-turquoise-vs-crystal-serpent-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-crystal-serpent-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-crystal-serpent-defeat.mp4"};
  victoryVideoPairs["hero-03"]["armoured-knight"] = {opening: "/videos/battles/hero-03-turquoise-vs-armoured-knight-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-armoured-knight-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-armoured-knight-defeat.mp4"};
  victoryVideoPairs["hero-03"]["shadow-wyrm"] = {opening: "/videos/battles/hero-03-turquoise-vs-shadow-wyrm-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-shadow-wyrm-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-shadow-wyrm-defeat.mp4"};
  victoryVideoPairs["hero-03"]["ember-golem"] = {opening: "/videos/battles/hero-03-turquoise-vs-ember-golem-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-ember-golem-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-ember-golem-defeat.mp4"};
  victoryVideoPairs["hero-03"]["moon-stalker"] = {opening: "/videos/battles/hero-03-turquoise-vs-moon-stalker-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-moon-stalker-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-moon-stalker-defeat.mp4"};
  victoryVideoPairs["hero-03"]["thorn-queen"] = {opening: "/videos/battles/hero-03-turquoise-vs-thorn-queen-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-thorn-queen-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-thorn-queen-defeat.mp4", draw: "/videos/battles/hero-03-turquoise-vs-thorn-queen-draw.mp4"};
  victoryVideoPairs["hero-03"]["void-titan"] = {opening: "/videos/battles/hero-03-turquoise-vs-void-titan-victory.mp4", finale: "/videos/battles/hero-03-turquoise-vs-void-titan-victory.mp4", defeat: "/videos/battles/hero-03-turquoise-vs-void-titan-defeat.mp4"};
  victoryVideoPairs["hero-04"]["fire-imp"] = {opening: "/videos/battles/hero-04-red-vs-fire-imp-victory.mp4", finale: "/videos/battles/hero-04-red-vs-fire-imp-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-fire-imp-defeat.mp4"};
  victoryVideoPairs["hero-04"]["ice-dragon"] = {opening: "/videos/battles/hero-04-red-vs-ice-dragon-victory.mp4", finale: "/videos/battles/hero-04-red-vs-ice-dragon-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-ice-dragon-defeat.mp4"};
  victoryVideoPairs["hero-04"]["forest-demon"] = {opening: "/videos/battles/hero-04-red-vs-forest-demon-victory.mp4", finale: "/videos/battles/hero-04-red-vs-forest-demon-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-forest-demon-defeat.mp4"};
  victoryVideoPairs["hero-04"]["stone-brute"] = {opening: "/videos/battles/hero-04-red-vs-stone-brute-victory.mp4", finale: "/videos/battles/hero-04-red-vs-stone-brute-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-stone-brute-defeat.mp4", draw: "/videos/battles/hero-04-red-vs-stone-brute-draw.mp4"};
  victoryVideoPairs["hero-04"]["spectral-flame"] = {opening: "/videos/battles/hero-04-red-vs-spectral-flame-victory.mp4", finale: "/videos/battles/hero-04-red-vs-spectral-flame-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-spectral-flame-defeat.mp4"};
  victoryVideoPairs["hero-04"]["swamp-reaper"] = {opening: "/videos/battles/hero-04-red-vs-swamp-reaper-victory.mp4", finale: "/videos/battles/hero-04-red-vs-swamp-reaper-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-swamp-reaper-defeat.mp4"};
  victoryVideoPairs["hero-04"]["volcanic-colossus"] = {opening: "/videos/battles/hero-04-red-vs-volcanic-colossus-victory.mp4", finale: "/videos/battles/hero-04-red-vs-volcanic-colossus-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-volcanic-colossus-defeat.mp4"};
  victoryVideoPairs["hero-04"]["spider-demon"] = {opening: "/videos/battles/hero-04-red-vs-spider-demon-victory.mp4", finale: "/videos/battles/hero-04-red-vs-spider-demon-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-spider-demon-defeat.mp4"};
  victoryVideoPairs["hero-04"]["crystal-serpent"] = {opening: "/videos/battles/hero-04-red-vs-crystal-serpent-victory.mp4", finale: "/videos/battles/hero-04-red-vs-crystal-serpent-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-crystal-serpent-defeat.mp4"};
  victoryVideoPairs["hero-04"]["armoured-knight"] = {opening: "/videos/battles/hero-04-red-vs-armoured-knight-victory.mp4", finale: "/videos/battles/hero-04-red-vs-armoured-knight-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-armoured-knight-defeat.mp4", draw: "/videos/battles/hero-04-red-vs-armoured-knight-draw.mp4"};
  victoryVideoPairs["hero-04"]["shadow-wyrm"] = {opening: "/videos/battles/hero-04-red-vs-shadow-wyrm-victory.mp4", finale: "/videos/battles/hero-04-red-vs-shadow-wyrm-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-shadow-wyrm-defeat.mp4"};
  victoryVideoPairs["hero-04"]["ember-golem"] = {opening: "/videos/battles/hero-04-red-vs-ember-golem-victory.mp4", finale: "/videos/battles/hero-04-red-vs-ember-golem-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-ember-golem-defeat.mp4"};
  victoryVideoPairs["hero-04"]["moon-stalker"] = {opening: "/videos/battles/hero-04-red-vs-moon-stalker-victory.mp4", finale: "/videos/battles/hero-04-red-vs-moon-stalker-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-moon-stalker-defeat.mp4"};
  victoryVideoPairs["hero-04"]["thorn-queen"] = {opening: "/videos/battles/hero-04-red-vs-thorn-queen-victory.mp4", finale: "/videos/battles/hero-04-red-vs-thorn-queen-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-thorn-queen-defeat.mp4"};
  victoryVideoPairs["hero-04"]["void-titan"] = {opening: "/videos/battles/hero-04-red-vs-void-titan-victory.mp4", finale: "/videos/battles/hero-04-red-vs-void-titan-victory.mp4", defeat: "/videos/battles/hero-04-red-vs-void-titan-defeat.mp4"};
  victoryVideoPairs["hero-05"]["fire-imp"] = {opening: "/videos/battles/hero-05-redbeard-vs-fire-imp-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-fire-imp-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-fire-imp-defeat.mp4"};
  victoryVideoPairs["hero-05"]["ice-dragon"] = {opening: "/videos/battles/hero-05-redbeard-vs-ice-dragon-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-ice-dragon-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-ice-dragon-defeat.mp4"};
  victoryVideoPairs["hero-05"]["forest-demon"] = {opening: "/videos/battles/hero-05-redbeard-vs-forest-demon-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-forest-demon-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-forest-demon-defeat.mp4"};
  victoryVideoPairs["hero-05"]["stone-brute"] = {opening: "/videos/battles/hero-05-redbeard-vs-stone-brute-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-stone-brute-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-stone-brute-defeat.mp4"};
  victoryVideoPairs["hero-05"]["spectral-flame"] = {opening: "/videos/battles/hero-05-redbeard-vs-spectral-flame-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-spectral-flame-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-spectral-flame-defeat.mp4"};
  victoryVideoPairs["hero-05"]["swamp-reaper"] = {opening: "/videos/battles/hero-05-redbeard-vs-swamp-reaper-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-swamp-reaper-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-swamp-reaper-defeat.mp4"};
  victoryVideoPairs["hero-05"]["volcanic-colossus"] = {opening: "/videos/battles/hero-05-redbeard-vs-volcanic-colossus-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-volcanic-colossus-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-volcanic-colossus-defeat.mp4"};
  victoryVideoPairs["hero-05"]["spider-demon"] = {opening: "/videos/battles/hero-05-redbeard-vs-spider-demon-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-spider-demon-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-spider-demon-defeat.mp4"};
  victoryVideoPairs["hero-05"]["crystal-serpent"] = {opening: "/videos/battles/hero-05-redbeard-vs-crystal-serpent-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-crystal-serpent-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-crystal-serpent-defeat.mp4"};
  victoryVideoPairs["hero-05"]["armoured-knight"] = {opening: "/videos/battles/hero-05-redbeard-vs-armoured-knight-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-armoured-knight-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-armoured-knight-defeat.mp4"};
  victoryVideoPairs["hero-05"]["shadow-wyrm"] = {opening: "/videos/battles/hero-05-redbeard-vs-shadow-wyrm-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-shadow-wyrm-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-shadow-wyrm-defeat.mp4"};
  victoryVideoPairs["hero-05"]["ember-golem"] = {opening: "/videos/battles/hero-05-redbeard-vs-ember-golem-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-ember-golem-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-ember-golem-defeat.mp4"};
  victoryVideoPairs["hero-05"]["moon-stalker"] = {opening: "/videos/battles/hero-05-redbeard-vs-moon-stalker-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-moon-stalker-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-moon-stalker-defeat.mp4"};
  victoryVideoPairs["hero-05"]["thorn-queen"] = {opening: "/videos/battles/hero-05-redbeard-vs-thorn-queen-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-thorn-queen-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-thorn-queen-defeat.mp4"};
  victoryVideoPairs["hero-05"]["void-titan"] = {opening: "/videos/battles/hero-05-redbeard-vs-void-titan-victory.mp4", finale: "/videos/battles/hero-05-redbeard-vs-void-titan-victory.mp4", defeat: "/videos/battles/hero-05-redbeard-vs-void-titan-defeat.mp4"};
  var journeyMonsters = ["fire-imp", "ice-dragon", "forest-demon", "stone-brute", "spectral-flame", "swamp-reaper", "volcanic-colossus", "spider-demon", "crystal-serpent", "armoured-knight", "shadow-wyrm", "ember-golem", "moon-stalker", "thorn-queen", "void-titan"];
  function cellId(row, column) { return row + "-" + column; }
  function winnerLabel(match) {
    if (match.winner !== "red" && match.winner !== "yellow") return "";
    var player = match.config.players[match.winner];
    var name = player.kind === "computer" ? "Computer" : player.name;
    return name + " " + (match.winner === "red" ? "🔴" : "🟡") + " wins";
  }
  function battleMonsterName(zone, battleNumber) {
    var monsterNames = [
      "Fire Imp",
      "Ice Dragon",
      "Forest Demon",
      "Stone Brute",
      "Spectral Flame",
      "Swamp Reaper",
      "Volcanic Colossus",
      "Spider Demon",
      "Crystal Serpent",
      "Armoured Knight",
      "Shadow Wyrm",
      "Ember Golem",
      "Moon Stalker",
      "Thorn Queen",
      "Void Titan"
    ];
    var index = Math.max(0, Math.min(monsterNames.length - 1, Number(zone) || 0));
    return monsterNames[index];
  }
  function blockersFor(settings) {
    var target = Math.min(25, Math.max(0, settings.blockerCount || 0));
    var seed = (settings.state.realm * 1009) + (settings.state.zone * 101) + settings.state.battle;
    var result = [], used = {};
    while (result.length < target) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      var row = seed % core.BOARD_SIZE;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      var column = seed % core.BOARD_SIZE;
      var id = cellId(row, column);
      if (id === "4-4" || used[id]) continue;
      used[id] = true;
      result.push(id);
    }
    return result;
  }
  function cancelComputer() { if (timer) { clearTimeout(timer); timer = null; } }
  function cancelResultRestart() { if (resultTimer) { clearTimeout(resultTimer); resultTimer = null; } }
  function stopVictoryVideo() {
    if (victoryVideoDelayTimer) { clearTimeout(victoryVideoDelayTimer); victoryVideoDelayTimer = null; }
    victoryVideoActive = false;
    if (!victoryVideo) return;
    victoryVideo.oncanplay = null;
    victoryVideo.onloadeddata = null;
    victoryVideo.onerror = null;
    victoryVideo.pause();
    victoryVideo.removeAttribute("src");
    victoryVideo.load();
    victoryVideo.hidden = true;
  }
  function victoryVideoPath(hero, variant, zone) {
    var key = hero && hero.appearanceId && heroVideoKeys[hero.appearanceId];
    var monster = journeyMonsters[Math.max(0, Math.min(journeyMonsters.length - 1, Number(zone) || 0))];
    var heroPairs = victoryVideoPairs[key] || {};
    var pair = heroPairs[monster] || {};
    return pair[variant] || "";
  }
  function drawVideoPath(hero, zone) {
    var key = hero && hero.appearanceId && heroVideoKeys[hero.appearanceId];
    var monster = journeyMonsters[Math.max(0, Math.min(journeyMonsters.length - 1, Number(zone) || 0))];
    var heroPairs = victoryVideoPairs[key] || {};
    var pair = heroPairs[monster] || {};
    return pair.draw || "";
  }
  function playDrawVideo(match) {
    if (!victoryVideo || match.winner !== "draw" || !match.config || !match.config.players ||
        match.config.players.red.kind !== "human") return;

    var videoZone = journeyRun && journeyRun.state ? journeyRun.state.zone : 0;
    victoryVideoActive = true;
    victoryVideoDelayTimer = setTimeout(function() {
      victoryVideoDelayTimer = null;
      if (!session || session.active !== match) { victoryVideoActive = false; return; }

      var source = drawVideoPath(journeySnapshot, videoZone);
      if (!source) { victoryVideoActive = false; return; }

      var videoRevealed = false;
      var revealWhenReady = function() {
        if (videoRevealed || !victoryVideoActive || !session || session.active !== match) return;
        videoRevealed = true;
        victoryVideo.hidden = false;
        var playback = victoryVideo.play();
        if (playback && playback.catch) playback.catch(function() {
          victoryVideoActive = false;
          victoryVideo.hidden = true;
        });
      };

      var videoFailed = function() {
        victoryVideoActive = false;
        victoryVideo.hidden = true;
      };

      victoryVideo.oncanplay = revealWhenReady;
      victoryVideo.onloadeddata = revealWhenReady;
      victoryVideo.onerror = videoFailed;
      victoryVideo.src = source;
      victoryVideo.hidden = true;
    }, 1000);
  }

  function playVictoryVideo(match, finalBattle) {
    if (!victoryVideo || (match.winner !== "red" && match.winner !== "yellow") || match.config.players.red.kind !== "human") return;
    var videoZone = journeyRun && journeyRun.state ? journeyRun.state.zone : 0;
    victoryVideoActive = true;
    victoryVideoDelayTimer = setTimeout(function() {
      victoryVideoDelayTimer = null;
      if (!session || session.active !== match) { victoryVideoActive = false; return; }
      var variant = match.winner === "yellow" ? "defeat" : finalBattle ? "finale" : "opening";
      var source = victoryVideoPath(journeySnapshot, variant, videoZone);
      if (!source) { victoryVideoActive = false; return; }
      var videoRevealed = false;
      var revealWhenReady = function() {
        if (videoRevealed || !victoryVideoActive || !session || session.active !== match) return;
        videoRevealed = true;
        victoryVideo.hidden = false;
        var playback = victoryVideo.play();
        if (playback && playback.catch) playback.catch(function() { victoryVideoActive = false; victoryVideo.hidden = true; });
      };
      var videoFailed = function() { victoryVideoActive = false; victoryVideo.hidden = true; };
      victoryVideo.oncanplay = revealWhenReady;
      victoryVideo.onloadeddata = revealWhenReady;
      victoryVideo.onerror = videoFailed;
      victoryVideo.src = source;
      // Keep the board visible until the browser has decoded enough data to
      // present a real frame. This avoids Redmi's grey native video surface.
      victoryVideo.hidden = true;
      victoryVideo.load();
      if (victoryVideo.readyState >= 3) revealWhenReady();
    }, 1000);
  }
  function syncBattleRuntime() {
    if (!battleStore || !battleStore.runtime || !session) return;
    battleStore.runtime.set({
      playerName: journeySnapshot && journeySnapshot.playerName,
      progress: journeyRun && battleStore.progressKey(journeyRun.state),
      snapshot: journeySnapshot,
      run: journeyRun,
      session: session
    });
  }
  function canonicalPlayerId() {
    return runStore.create().playerIdentity(journeyRun.playerName).playerId;
  }

  function createBattle() {
    rescuePersistenceBlocked = false;
    pendingRescue = null;
    stopVictoryVideo();
    journeySnapshot = heroStoreApi.create().readActive();
    journeyRun = runStore.create().load(journeySnapshot);

    // Refresh server-backed balance on battle entry so rescue spend decisions
    // and displayed keys reflect the authoritative server allocation.
    if (keyBalanceApi && journeyRun && journeyRun.playerName) {
      var cfg = window.FINK_MONETIZATION || {};
      if (cfg.workerUrl && window.FinkEntitlementSession && window.FinkEntitlementClient) {
        try {
          var jbSessionClient = window.FinkEntitlementSession.create({baseUrl: cfg.workerUrl, storage: window.localStorage});
          var jbEntitlementClient = window.FinkEntitlementClient.create({baseUrl: cfg.workerUrl, session: jbSessionClient});
          keyBalanceApi.create().refreshServerBalance(journeyRun.playerName, jbEntitlementClient).then(function() {
            if (journeyRun && journeyRun.playerName) {
              journeyRun.rescueKeys = keyBalanceApi.create().available(journeyRun.playerName);
            }
          }).catch(function() {});
        } catch (e) {}
      }
    }

    // Resolve any debit-side recovery journal before a view can reuse an older
    // runtime or board. The transaction helper enforces owner/progress identity.
    var currentProgress = battleStore.progressKey(journeyRun.state);
    var currentIdentity = "journey:" + canonicalPlayerId() + ":" + currentProgress;
    var recovery = rescueTransaction.recover({run: journeyRun, snapshot: journeySnapshot,
      progress: currentProgress, battleIdentity: currentIdentity,
      runStore: runStore.create(), battleStore: battleStore.create()});
    if (recovery.ok && recovery.pending) journeyRun = recovery.run;
    if (!recovery.ok && recovery.paid) rescuePersistenceBlocked = true;

    // There is exactly ONE live Journey battle. 2D and 3D are only
    // presentations of that shared session.
    var live = battleStore && battleStore.runtime && battleStore.runtime.get();
    if (!recovery.pending && !rescuePersistenceBlocked && live &&
        live.playerName === journeySnapshot.playerName &&
        live.progress === currentProgress &&
        live.session &&
        live.session.active &&
        live.session.active.status !== "complete") {
      journeySnapshot = live.snapshot;
      journeyRun = live.run;
      session = live.session;
      battle = journeyStore.battleSettings({
        playerName: journeySnapshot.playerName,
        keys: journeyRun.rescueKeys,
        state: journeyRun.state
      });
      heading.textContent = "Journey battle · " + battleMonsterName(journeyRun.state.zone, journeyRun.state.battle);
      return;
    }

    battle = journeyStore.battleSettings({playerName: journeySnapshot.playerName, keys: journeyRun.rescueKeys, state: journeyRun.state});
    heading.textContent = "Journey battle · " + battleMonsterName(journeyRun.state.zone, journeyRun.state.battle);
    var profiles = profileStore.create().load();
    var computerProfile = profiles.people["Computer 2"] || {keys: 0};
    session = sessions.createSession({mode: "continuous", linkTarget: battle.linkTarget, difficulty: battle.difficulty, pace: "normal", players: {red: {id: "journey-hero", name: battle.playerName || "Journey Hero", kind: "human"}, yellow: "computer2"}}, {startingSide: journeyRun.state.battle % 2 === 0 ? "red" : "yellow", blocked: blockersFor(battle), rescueKeys: {red: battle.rescueKeys, yellow: Number(computerProfile.keys || 0)}});
    var saved = recovery.ok && recovery.pending ? recovery.match : battleStore.create().load(journeySnapshot, journeyRun.state);
    if (saved) {
      // A saved board can pre-date the canonical key migration. Its board and
      // moves remain valid, but the named player's current key balance wins.
      saved.rescueKeys.red = journeyRun.rescueKeys;
      session.active = saved;
      session.phase = saved.status === "playing" ? "playing" : "setup";
    }
    syncBattleRuntime();
    // A crash can occur after the paid terminal move is saved but before the
    // Journey result advances progress. Replay that result once on reload.
    if (saved && saved.status === "complete" && !rescuePersistenceBlocked) recordCompletion();
  }
  async function saveLiveBattle() {
    if (!session || !session.active) return;
    if (rescuePersistenceBlocked) {
      var progress = battleStore.progressKey(journeyRun.state);
      var recovered = rescueTransaction.recover({run: journeyRun, snapshot: journeySnapshot,
        progress: progress, battleIdentity: "journey:" + canonicalPlayerId() + ":" + progress,
        runStore: runStore.create(), battleStore: battleStore.create()});
      if (!recovered.ok || !recovered.pending) return false;
      journeyRun = recovered.run;
      session.active = recovered.match;
      pendingRescue = null;
      rescuePersistenceBlocked = false;
      syncBattleRuntime();
      if (session.active.status === "complete") recordCompletion();
      return false; // require a fresh player action after recovery is visible
    }
    var outcome = await rescueTransaction.commit({pending: pendingRescue, matchId: session.activeMatchId,
      run: journeyRun, match: session.active, snapshot: journeySnapshot,
      runStore: runStore.create(), battleStore: battleStore.create()});
    if (!outcome.ok) {
      journeyRun = outcome.run || journeyRun;
      if (!outcome.paid && pendingRescue) {
        session.active = outcome.match || pendingRescue.previousMatch;
        pendingRescue = null;
        console.error("Rescue Key spend failed; rescue move was not saved", outcome.reason);
      } else if (outcome.paid) {
        rescuePersistenceBlocked = true;
        console.error("Rescue move spend succeeded but match persistence failed", outcome.error || outcome.reason);
      }
      syncBattleRuntime();
      return false;
    }
    journeyRun = outcome.run;
    pendingRescue = null;
    syncBattleRuntime();
    return true;
  }
  function playMoveEffects(match) {
    app.audio.playEffect("move");
    if (match.status !== "complete") return;
    if (match.winner === "draw") {
      playDrawVideo(match);
      return;
    }
    if (match.winner !== "red" && match.winner !== "yellow") return;
    if (match.config.players[match.winner].kind === "computer") { app.audio.playEffect("computer-win"); playVictoryVideo(match, false); }
    else { app.audio.playEffect("human-win"); playVictoryVideo(match, journeyRun.state.zone === 14); }
  }
  async function recordJourneyScore(match, completedProgress) {
    var winner = match.winner;
    if (winner !== "red" && winner !== "yellow") return;
    try {
      var key = "fink.refactor.scoreboard.v1", rows = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(rows)) rows = [];
      var name = match.config.players[winner].kind === "computer" ? "Finkputer" : match.config.players[winner].name;
      var row = rows.filter(function(item) { return item && item.name === name && item.mode === winner; })[0];
      if (!row) { row = {mode: winner, name: name, win: 0, score: 0}; rows.push(row); }
      // The marker shares the score write, making retries idempotent after a
      // failed Journey progress save or a switch between board presentations.
      row.journeyResultRefs = row.journeyResultRefs && typeof row.journeyResultRefs === "object" ? row.journeyResultRefs : {};
      var resultRef = String(journeyRun.playerName || "").trim().toLowerCase() + ":" + completedProgress;
      if (row.journeyResultRefs[resultRef]) return;
      row.win = Number(row.win || 0) + 1;
      row.score = Number(row.score || 0) + Number(match.config.linkTarget || 4) * 100;
      row.journeyResultRefs[resultRef] = true;
      localStorage.setItem(key, JSON.stringify(rows));
    } catch (error) {}
  }
  async function recordCompletion() {
    // An unresolved paid move cannot advance Journey, even if its old saved
    // board was already complete when this presentation initialized.
    if (rescuePersistenceBlocked) return;
    // A winning Rescue must pass spend and durable-match verification first.
    if (pendingRescue && !(await saveLiveBattle())) return;
    var winner = session.active.winner;
    // Validate the terminal board with Game Core before recording either
    // Journey progress or the associated visible victory score.
    if (!core.validateCompletedMatch(session.active)) {
      completionPersistenceFailure = "The completed match could not be validated and was not recorded.";
      return;
    }
    var completedProgress = battleStore.progressKey(journeyRun.state);
    // The score marker is idempotent and shares its write with the score;
    // write it before Journey advancement so retries cannot double-count.
    var result = runStore.create().recordMatchResult(journeyRun, winner,
      session.active.rescueKeys.red, completedProgress, rescuePersistenceBlocked, session.active);
    if (!result.ok) { journeyRun = result.run || journeyRun; completionPersistenceFailure = "Journey result could not be saved (" + String(result.reason || "storage failure") + "). Your completed match is retained."; return; }
    completionPersistenceFailure = "";
    journeyRun = result.run || journeyRun;
    session.active.rescueKeys.red = journeyRun.rescueKeys;
    if (!result.recorded) return;
    recordJourneyScore(session.active, completedProgress);
    document.dispatchEvent(new CustomEvent("fink:journey-run-updated"));
  }
  function render() {
    var match = session.active;
    var legal = {};
    core.legalMoves(match).forEach(function(cell) { legal[cellId(cell.row, cell.column)] = true; });
    var winning = (match.status === "complete" && (match.winner === "red" || match.winner === "yellow")) ? core.winningCells(match, match.winner) : [];
    function isWinningCell(row, column) {
      return winning.some(function(cell) { return cell.row === row && cell.column === column; });
    }
    var html = "<div class='game_board_grid" + (use3d ? " board_3d" : "") + "' role='grid' aria-label='9 by 9 Journey battle board'>";
    for (var row = 0; row < core.BOARD_SIZE; row += 1) for (var column = 0; column < core.BOARD_SIZE; column += 1) {
      var id = cellId(row, column);
      var side = match.board[id];
      var lastPlayed = match.lastMove && id === cellId(match.lastMove.row, match.lastMove.column);
      var blocked = match.blocked[id];
      var canRescue = blocked && match.turn === "red" && match.rescueKeys.red > 0 && match.status === "playing";
      var label = side ? match.config.players[side].name : blocked ? "Blocked path" : legal[id] ? "Open path" : "Unavailable path";
      var pieceMarkup = "";
      if (side && avatars) {
        var rawPiece = avatars.journeyPiece(match.config.players[side], side, journeyRun.state.zone);
        pieceMarkup = use3d ? "<span class='scene_piece' data-side='" + side + "'>" + rawPiece + "</span>" : rawPiece;
      }
      html += "<button type='button' class='cells" + (side ? " " + side + " clicked" : "") + (lastPlayed ? " last_played" : "") + (isWinningCell(row, column) ? " winning_cell" : "") + (blocked ? " blocked" : "") + (legal[id] ? " enabled" : "") + "' data-shell-cell='" + id + "'" + (blocked ? " data-obstacle-symbol='✦'" : "") + " aria-label='" + label + "'" + (legal[id] || canRescue ? "" : " disabled") + ">" + pieceMarkup + "</button>";
    }
    board.innerHTML = html + "</div>";
    board.classList.add("board_ready");
    redPlayer.innerHTML = "<span class='refactor_hud_art'>" + (avatars ? avatars.badge(match.config.players.red.name) : "") + "</span><span class='refactor_hud_info'><strong>" + match.config.players.red.name + "</strong><span>🔑 " + match.rescueKeys.red + "</span></span>";
    yellowPlayer.innerHTML = "<span class='refactor_hud_info'><strong>" + match.config.players.yellow.name + "</strong><span>🔑 " + match.rescueKeys.yellow + "</span></span><span class='refactor_hud_art'>" + (avatars ? (match.config.players.yellow.kind === "computer" ? avatars.journeyMonsterBadge(journeyRun.state.zone) : avatars.badge(match.config.players.yellow.name)) : "") + "</span>";
    redPlayer.setAttribute("aria-label", match.config.players.red.name + ", " + match.rescueKeys.red + " Rescue Keys");
    yellowPlayer.setAttribute("aria-label", match.config.players.yellow.name + ", " + match.rescueKeys.yellow + " Rescue Keys");
    links.textContent = "Links · " + match.config.linkTarget;
    power.textContent = "Power · " + (match.config.difficulty === "medium" ? "Normal" : match.config.difficulty.replace(/\b\w/g, function(letter) { return letter.toUpperCase(); }));
    speed.textContent = "Speed · " + match.config.pace.replace(/\b\w/g, function(letter) { return letter.toUpperCase(); });
    start.hidden = match.status === "playing" || (match.status === "complete" && resultPending);
    status.hidden = (match.status !== "complete" || !resultPending) && !completionPersistenceFailure;
    start.textContent = match.status !== "complete" ? "Start battle" : match.winner === "red" ? "Enter battle" : "Replay battle";
    if (match.status === "setup") { turn.removeAttribute("data-side"); turn.textContent = "Ready to start"; status.textContent = Object.keys(match.blocked).length ? "Blockers can be cleared with a Rescue Key when it is your turn." : "This path has no blockers."; }
    else if (match.status === "playing") { turn.setAttribute("data-side", match.turn); turn.textContent = match.config.players[match.turn].name + "'s turn"; status.textContent = ""; }
    else { turn.setAttribute("data-side", match.winner === "yellow" ? "yellow" : "red"); turn.textContent = match.winner === "draw" ? "Draw" : winnerLabel(match); status.textContent = match.winner === "draw" ? "Draw" : winnerLabel(match); }
    if (completionPersistenceFailure) status.textContent += " · " + completionPersistenceFailure;
    boardChaos.sync(match.status === "playing");
  }
  function scheduleComputer() {
    cancelComputer();
    var effect = sessions.activeTurnEffect(session);
    if (effect.type !== "schedule-computer-turn") return;
    var matchId = effect.matchId;
    timer = setTimeout(async function() {
      if (rescuePersistenceBlocked || session.activeMatchId !== matchId || session.active.status !== "playing") return;
      var rescue = computer.chooseRescueMove && computer.chooseRescueMove(session.active), choice = rescue || computer.chooseMove(session.active);
      if (!choice) return;
      var previousMatch = session.active;
      var isRescueAttempt = !!rescue;
      var result = rescue ? core.rescueBlockedCell(session.active, session.active.turn, rescue) : core.playMove(session.active, session.active.turn, choice);
      session.active = result.state;
      if (isRescueAttempt && result.event && result.event.type !== "rejected" && result.event.side === "red") {
        var refState = journeyRun && journeyRun.state || {};
        var pid = canonicalPlayerId();
        var rescueCell = cellId(result.event.cell.row, result.event.cell.column) || cellId(rescue.row, rescue.column);
        pendingRescue = {
          matchId: session.activeMatchId,
          cell: rescueCell,
          balance: session.active.rescueKeys.red,
          authorization: result,
          previousMatch: previousMatch,
          reference: "rescue:" + pid + ":" + (Number(refState.realm) || 1) + ":" + (Number(refState.zone) || 0) + ":" + (Number(refState.battle) || 0) + ":" + rescueCell,
          source: "battle-rescue"
        };
      }
      playMoveEffects(session.active);
      if (session.active.status === "complete") recordCompletion();
      else await saveLiveBattle();
      render();
      scheduleResultRestart();
      scheduleComputer();
    }, 300);
  }
  function scheduleResultRestart() {
    cancelResultRestart();
    if (!session || session.active.status !== "complete" || completionPersistenceFailure) return;
    resultPending = true;
    render();
      resultTimer = setTimeout(async function() {
      resultTimer = null;
      if (!session || session.active.status !== "complete") return;
      resultPending = false;
      render();
        resultTimer = setTimeout(async function() {
          resultTimer = null;
          if (!session || session.active.status !== "complete") return;
          board.innerHTML = "";
          battleStore.create().clear(journeySnapshot);
          createBattle();
          session = sessions.startActiveMatch(session).session;
          await saveLiveBattle();
        render();
        scheduleComputer();
        }, victoryVideoActive ? 4500 : 1500);
    }, 2000);
  }
  start.addEventListener("click", async function() {
    if (rescuePersistenceBlocked) { await saveLiveBattle(); render(); return; }
    if (!isActiveBoardEngine()) return;
    if (!session) {
      createBattle();
    }
    if (session.active.status === "complete") {
      if (completionPersistenceFailure) { recordCompletion(); render(); if (completionPersistenceFailure) return; }
      cancelResultRestart();
      resultPending = false;
      board.innerHTML = "";
      battleStore.create().clear(journeySnapshot);
      createBattle();
      session = sessions.startActiveMatch(session).session;
      await saveLiveBattle();
      render();
      scheduleComputer();
      return;
    }
    session = sessions.startActiveMatch(session).session;
    await saveLiveBattle();
    render();
    scheduleComputer();
  });
  board.addEventListener("click", async function(event) {
    if (rescuePersistenceBlocked) { await saveLiveBattle(); render(); return; }
    if (!isActiveBoardEngine()) return;
    var cell = event.target.getAttribute("data-shell-cell");
    if (!cell || session.active.status !== "playing") return;
    var previousMatch = session.active;
    var action = session.active.blocked[cell] ? core.rescueBlockedCell : core.playMove;
    var isRescueAttempt = session.active.blocked[cell];
    var result = action(session.active, session.active.turn, cell);
    session.active = result.state;
    if (isRescueAttempt && result.event && result.event.type !== "rejected" && result.event.side === "red") {
      var refState = journeyRun && journeyRun.state || {};
      var pid = canonicalPlayerId();
      var rescueCell = cellId(result.event.cell.row, result.event.cell.column) || cell;
      pendingRescue = {
        matchId: session.activeMatchId,
        cell: rescueCell,
        balance: session.active.rescueKeys.red,
        authorization: result,
        previousMatch: previousMatch,
        reference: "rescue:" + pid + ":" + (Number(refState.realm) || 1) + ":" + (Number(refState.zone) || 0) + ":" + (Number(refState.battle) || 0) + ":" + rescueCell,
        source: "battle-rescue"
      };
    }
      playMoveEffects(session.active);
      if (session.active.status === "complete") recordCompletion();
      else await saveLiveBattle();
    render();
    scheduleResultRestart();
    scheduleComputer();
  });
  document.addEventListener("fink:board-mode-changed", function(event) {
    var mode = event.detail && event.detail.mode;
    if (mode !== "2d" && mode !== "3d") return;

    setRuntimeBoardMode(mode);

    if (window.location.hash !== "#battle") return;

    if (mode !== BOARD_ENGINE) {
      // Inactive presentation must never save or mutate the canonical battle.
      cancelComputer();
      cancelResultRestart();
      boardChaos.stop();
      resultPending = false;
      stopVictoryVideo();
      use3d = false;
      board.classList.remove("fink_3d_board");
      return;
    }

    createBattle();
    use3d = !reduced;
    board.classList.toggle("fink_3d_board", use3d);
    board.innerHTML = "";

    if (!session) {
      createBattle();
    }
    if (session.active.status === "complete") {
      battleStore.create().clear(journeySnapshot);
      createBattle();
    }
    if (session.active.status === "setup") {
      session = sessions.startActiveMatch(session).session;
    }

    render();
    scheduleComputer();
  });
  document.addEventListener("fink:route-changed", async function(event) {
    if (!isActiveBoardEngine()) return;
    var route = event.detail && event.detail.route;

    if (route === "battle") {
      setRuntimeBoardMode(getBoardMode());
    }

    if (route === "battle" && isActiveBoardEngine()) {
      use3d = !reduced;
      board.classList.toggle("fink_3d_board", use3d);
    }

    if (route !== "battle") {
      if (!isActiveBoardEngine()) return;
      cancelComputer();
      cancelResultRestart();
      boardChaos.stop();
      resultPending = false;
      stopVictoryVideo();
      if (session && session.active.status === "playing") await saveLiveBattle();
      setRuntimeBoardMode(null);
      return;
    }
    if (!isActiveBoardEngine()) return;
    if (!session) {
      createBattle();
      if (session.active.status === "setup") {
        session = sessions.startActiveMatch(session).session;
      }
    }
    if (session.active.status === "complete") {
      battleStore.create().clear(journeySnapshot);
      createBattle();
      if (session.active.status === "setup") {
        session = sessions.startActiveMatch(session).session;
      }
    }
    render();
    scheduleComputer();
  });
  document.addEventListener("fink:hero-changed", async function() {
    if (!isActiveBoardEngine()) return;
    // A hero switch must never reuse the previous hero's live board. Preserve
    // that board under its original owner, cancel all old effects, and build
    // the next battle from the newly selected hero before rendering anything.
    cancelComputer();
    cancelResultRestart();
    resultPending = false;
      if (session && session.active && session.active.status === "playing") await saveLiveBattle();
    board.innerHTML = "";
    createBattle();
    render();
  });
  if (window.FinkRefactorShell &&
      window.FinkRefactorShell.router &&
      window.location.hash === "#battle" &&
      isActiveBoardEngine()) {
    createBattle();
    render();
    scheduleComputer();
  }

  // React to wallet changes from other views (Classic, Rescue Keys Store, etc.)
  if (document && typeof document.addEventListener === "function") {
    document.addEventListener("fink:wallet-changed", function(event) {
      if (!isActiveBoardEngine()) return;
      var detail = event.detail || {};
      if (detail.playerName && journeyRun && journeyRun.playerName &&
          detail.playerName !== journeyRun.playerName) return;
      if (keyBalanceApi && journeyRun && journeyRun.playerName) {
        journeyRun.rescueKeys = keyBalanceApi.create().available(journeyRun.playerName);
      }
      if (session && session.active && session.active.rescueKeys &&
          journeyRun && journeyRun.rescueKeys !== undefined) {
        session.active.rescueKeys.red = journeyRun.rescueKeys;
      }
      render();
    });
  }
})();
