/* Fink StoryLive controller. Owns the Home view's presentation state and
 * media lifecycle. Media-tolerant: falls back to a static presentation when
 * narration or battle footage is missing or blocked. Never reveals an
 * outcome. Loads at most one media element at a time. */
(function () {
  "use strict";
  var root = window;
  var storyLive = root.FinkStoryLive;
  if (!storyLive) return;

  var NARRATION = {
    kicker: "The FinkLinks story",
    title: "Stand up for the village",
    body: "In the quiet village the Finkputer monsters scattered the links. A hero stands up to fight for the villagers. Link by link, the path is rebuilt."
  };

  var view = document.getElementById("refactor-home-view");
  var narrationTitle = document.getElementById("refactor-storylive-narration-title");
  var narrationBody = document.getElementById("refactor-storylive-narration-body");
  var narrationKicker = document.getElementById("refactor-storylive-narration-kicker");
  var narrationStage = document.getElementById("refactor-storylive-narration-stage");
  var battleStage = document.getElementById("refactor-storylive-battle-stage");
  var battleVideo = document.getElementById("refactor-storylive-battle-video");
  var battleArt = document.getElementById("refactor-storylive-battle-art");
  var battleCopy = document.getElementById("refactor-storylive-battle-copy");
  var pauseButton = document.getElementById("refactor-storylive-pause");
  var resumeButton = document.getElementById("refactor-storylive-resume");
  var replayNarrationButton = document.getElementById("refactor-storylive-replay-narration");
  var replayBattleButton = document.getElementById("refactor-storylive-replay-battle");
  var nextButton = document.getElementById("refactor-storylive-next");
  var status = document.getElementById("refactor-storylive-status");
  var autoplayToggle = document.getElementById("refactor-storylive-autoplay");
  var fallback = document.getElementById("refactor-storylive-fallback");
  var progress = document.getElementById("refactor-storylive-progress");

  if (!view || !narrationTitle || !narrationBody || !battleStage) return;

  var api = storyLive.create({storage: localStorage});
  var state = {part: "narration", playing: true, timer: null};

  function setStatus(text) { if (status) status.textContent = text; }
  function showPart(part) {
    state.part = part;
    var isBattle = part === "battle";
    view.setAttribute("data-storylive-part", part);
    if (narrationStage) narrationStage.hidden = !isBattle ? false : true;
    if (battleStage) battleStage.hidden = !isBattle;
    if (progress) progress.setAttribute("data-part", part);
    // The showcase never turns into a call to action. The old "Continue to
    // Games" button duplicated the Home panel's "Explore game modes" call to
    // action, so the button now only advances the narration to the showcase
    // and is hidden once the showcase itself is on screen.
    if (nextButton) { nextButton.hidden = isBattle; nextButton.textContent = "Show the battle"; }
    setStatus(isBattle ? "Battle showcase in progress" : "Story narration");
  }
  function renderNarration() {
    narrationKicker.textContent = NARRATION.kicker;
    narrationTitle.textContent = NARRATION.title;
    narrationBody.textContent = NARRATION.body;
  }
  function loadBattle() {
    var showcase = api.battleShowcase("hero-01");
    if (!showcase || !api.isOutcomeNeutral(showcase.src)) {
      if (battleArt) { battleArt.hidden = false; battleArt.setAttribute("aria-hidden", "false"); }
      if (battleVideo) battleVideo.hidden = true;
      if (battleCopy) battleCopy.textContent = "The hero raises a link against the Finkputer monster. Watch the battle and feel the rhythm of every move.";
      setStatus("Battle showcase (illustrated)");
      return;
    }
    if (battleVideo) {
      battleVideo.hidden = false;
      battleVideo.src = showcase.src;
      battleVideo.load();
      if (battleArt) battleArt.hidden = true;
      if (battleCopy) battleCopy.textContent = "A hero fights a Finkputer monster. The clash is shown in progress — the outcome is yours to decide.";
      setStatus("Battle showcase (footage)");
      api.tryPlay(battleVideo);
    }
  }
  function clearTimer() { if (state.timer) { clearTimeout(state.timer); state.timer = null; } }
  function advance() { showPart("battle"); loadBattle(); }
  function startAutoAdvance() {
    clearTimer();
    if (state.part !== "narration" || !api.autoplay()) return;
    state.timer = setTimeout(advance, 9000);
  }
  function pause() {
    state.playing = false;
    api.pause(battleVideo);
    clearTimer();
    setStatus("Paused");
  }
  function resume() {
    state.playing = true;
    if (state.part === "battle" && battleVideo && !battleVideo.hidden) api.tryPlay(battleVideo);
    startAutoAdvance();
    setStatus(state.part === "battle" ? "Battle showcase in progress" : "Story narration");
  }
  function replayNarration() {
    clearTimer();
    showPart("narration");
    renderNarration();
    startAutoAdvance();
  }
  function replayBattle() {
    clearTimer();
    if (battleVideo) { try { battleVideo.currentTime = 0; } catch (error) {} }
    loadBattle();
  }
  function toggleAutoplay() {
    api.setAutoplay(!api.autoplay());
    if (autoplayToggle) autoplayToggle.setAttribute("aria-pressed", api.autoplay() ? "true" : "false");
    if (api.autoplay()) startAutoAdvance(); else pause();
  }

  if (narrationTitle) narrationTitle.textContent = NARRATION.title;
  renderNarration();
  showPart("narration");
  loadBattle();
  startAutoAdvance();

  if (pauseButton) pauseButton.addEventListener("click", pause);
  if (resumeButton) resumeButton.addEventListener("click", resume);
  if (replayNarrationButton) replayNarrationButton.addEventListener("click", replayNarration);
  if (replayBattleButton) replayBattleButton.addEventListener("click", replayBattle);
  if (nextButton) nextButton.addEventListener("click", function () {
    // The showcase button only moves the presentation forward. It no longer
    // doubles as a "Continue to Games" call to action; the Home panel's
    // "Explore game modes" button owns that destination.
    if (state.part === "narration") advance();
  });
  if (autoplayToggle) {
    autoplayToggle.addEventListener("click", toggleAutoplay);
    autoplayToggle.setAttribute("aria-pressed", api.autoplay() ? "true" : "false");
  }
  if (battleVideo) {
    battleVideo.addEventListener("ended", function () { setStatus("Battle footage ended — replay or continue"); });
    battleVideo.addEventListener("error", function () {
      if (battleArt) { battleArt.hidden = false; battleArt.setAttribute("aria-hidden", "false"); }
      battleVideo.hidden = true;
      setStatus("Battle footage unavailable — illustrated fallback");
    });
  }
  if (fallback) fallback.hidden = false;

  window.FinkStoryLiveController = {
    pause: pause, resume: resume, replayNarration: replayNarration,
    replayBattle: replayBattle, showPart: showPart, state: function () { return state; }
  };
})();