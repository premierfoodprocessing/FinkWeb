/* Fink Home cinematic montage.
 *
 * Presents the hero cinematic montage on the Home screen. The montage is a
 * silent, seamless loop, so playback is muted, inline and looping, with the
 * poster frame shown until the video can play.
 *
 * Autoplay is attempted, but browsers may refuse it before the user has
 * interacted with the page. In that case the poster stays visible, the status
 * explains that playback is paused, and the control offers to start it. The
 * control also pauses and resumes a running montage.
 *
 * This module only drives the presentation. It does not touch game state,
 * the journey, the wallet, or any gameplay.
 */
(function (root) {
  "use strict";

  var video = document.getElementById("refactor-home-montage");
  var toggle = document.getElementById("refactor-home-montage-toggle");
  var status = document.getElementById("refactor-home-montage-status");
  if (!video) return;

  function setStatus(text) { if (status) status.textContent = text; }

  function isPlaying() {
    return !video.paused && !video.ended && video.readyState > 2;
  }

  function describe() {
    if (video.error) return "The cinematic montage could not be loaded. The game is unaffected.";
    if (isPlaying()) return "Cinematic montage playing on loop.";
    if (video.readyState > 2) return "Cinematic montage paused.";
    return "Loading the cinematic montage…";
  }

  function updateControl() {
    if (!toggle) return;
    var playing = isPlaying();
    toggle.textContent = playing ? "Pause montage" : "Play montage";
    toggle.setAttribute("aria-pressed", playing ? "false" : "true");
  }

  function refresh() {
    setStatus(describe());
    updateControl();
  }

  function attemptPlay() {
    var promise = video.play();
    // Older browsers return undefined; newer ones return a promise that
    // rejects when autoplay is blocked.
    if (promise && typeof promise.catch === "function") {
      promise.catch(function () {
        // Autoplay was refused. The poster remains on screen and the control
        // becomes the way to start the montage.
        setStatus("Cinematic montage ready. Press Play montage to start it.");
        updateControl();
      });
    }
    refresh();
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      if (isPlaying()) {
        video.pause();
        setStatus("Cinematic montage paused.");
      } else {
        attemptPlay();
      }
      updateControl();
    });
  }
  video.addEventListener("play", refresh);
  video.addEventListener("pause", refresh);
  video.addEventListener("ended", refresh);
  video.addEventListener("error", function () {
    setStatus("The cinematic montage could not be loaded. The game is unaffected.");
    updateControl();
  });
  video.addEventListener("loadeddata", refresh);

  // The Home screen may be shown after the page load, so play when it appears.
  document.addEventListener("fink:route-changed", function (event) {
    if (!event.detail || event.detail.route !== "home") return;
    refresh();
    if (video.readyState > 2 && video.paused) attemptPlay();
  });

  if (video.readyState > 2) { refresh(); } else { attemptPlay(); }
  refresh();

  root.FinkHomeMontage = {
    video: video,
    play: attemptPlay,
    pause: function () { video.pause(); refresh(); },
    isPlaying: isPlaying
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
