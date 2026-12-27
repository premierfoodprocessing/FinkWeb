/* Fink StoryLive — continuous promotional presentation.
 *
 * Two consecutive parts:
 *   PART A: story narration (text + optional media)
 *   PART B: battle showcase (a hero fighting a Finkputer monster, in
 *           progress — never victory, never defeat)
 *
 * This module is intentionally media-tolerant. It will play narration and
 * battle footage when those assets exist and autoplay is permitted, and it
 * falls back to a static illustrated presentation when they do not. It never
 * reveals a battle outcome: the battle footage it selects is explicitly
 * outcome-neutral, and the module refuses to load any victory/defeat/draw
 * clip.
 *
 * It loads at most one media element at a time and never downloads every
 * available video. It does not alter battle rules, outcomes, rewards,
 * profiles, key balances, anonymous-player semantics, payment logic, or
 * saved-match behaviour.
 */
(function (root) {
  "use strict";

  var STORAGE_KEY = "fink.storylive.seen.v1";
  var AUTOPLAY_KEY = "fink.storylive.autoplay.v1";

// Outcome-neutral battle-showcase registry. Every entry MUST pass
  // isOutcomeNeutral (see below). As of this stage the repository contains no
  // outcome-neutral battle footage — every clip in www/video/battles is named
  // -victory.mp4, -defeat.mp4 or -draw.mp4 and would reveal an outcome. This
  // map is therefore intentionally empty, so the controller falls back to the
  // illustrated showcase. It is a registry to fill later, not a claim that
  // footage plays today.
  var BATTLE_SHOWCASE = {};

  function create(options) {
    options = options || {};
    var storage = options.storage || (typeof localStorage !== "undefined" ? localStorage : null);
    var clock = options.clock || Date.now;
    var audio = options.audio || null;

    var seen = false;
    var autoplay = true;
    try { seen = storage && storage.getItem(STORAGE_KEY) === "true"; } catch (error) { seen = false; }
    try { autoplay = storage && storage.getItem(AUTOPLAY_KEY) !== "false"; } catch (error) { autoplay = true; }

    function markSeen() {
      try { if (storage) storage.setItem(STORAGE_KEY, "true"); } catch (error) {}
      seen = true;
    }
    function setAutoplay(value) {
      autoplay = value === true;
      try { if (storage) storage.setItem(AUTOPLAY_KEY, autoplay ? "true" : "false"); } catch (error) {}
    }

    // Resolve the outcome-neutral battle showcase for a hero id. Returns null
    // when no safe showcase exists, so callers can fall back gracefully.
    function battleShowcase(heroId) {
      return BATTLE_SHOWCASE[heroId] || null;
    }

    // True when a video source is outcome-neutral (never victory/defeat/draw).
    function isOutcomeNeutral(src) {
      if (!src) return false;
      return !/-(victory|defeat|draw)\.mp4$/i.test(src);
    }

    function canPlayVideo(video) {
      if (!video) return false;
      if (video.readyState < 2) return false;
      return true;
    }

    function tryPlay(video) {
      if (!video || !autoplay) return false;
      try {
        video.muted = true;
        var promise = video.play();
        if (promise && typeof promise.catch === "function") promise.catch(function () {});
        return true;
      } catch (error) {
        return false;
      }
    }

    function pause(video) {
      if (!video) return;
      try { video.pause(); } catch (error) {}
    }

    return {
      storageKey: STORAGE_KEY,
      seen: function () { return seen; },
      markSeen: markSeen,
      autoplay: function () { return autoplay; },
      setAutoplay: setAutoplay,
      battleShowcase: battleShowcase,
      isOutcomeNeutral: isOutcomeNeutral,
      canPlayVideo: canPlayVideo,
      tryPlay: tryPlay,
      pause: pause
    };
  }

  root.FinkStoryLive = {
    create: create,
    storageKey: STORAGE_KEY
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FinkStoryLive;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);