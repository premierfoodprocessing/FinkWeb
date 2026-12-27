/* Central audio owner for the persistent refactored application shell. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkAudioManager = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";

  var VOLUMES = ["0.2", "1.0"];
  function validVolume(value) { return VOLUMES.indexOf(String(value)) >= 0 ? String(value) : "0.2"; }
  function create(storage) {
    storage = storage || (typeof localStorage === "undefined" ? null : localStorage);
    var channels = {};
    var scene = null;
    var suspendedScene = null;
    var muted = storage && storage.getItem("mute") === "true";
    var volume = validVolume(storage && storage.getItem("vol"));

    function apply(audio) {
      if (!audio) return;
      audio.muted = muted;
      audio.volume = Number(volume);
    }
    function register(name, audio) {
      channels[name] = audio;
      apply(audio);
      return audio;
    }
    function pause(name, reset) {
      var audio = channels[name];
      if (!audio) return false;
      try { audio.pause(); if (reset) audio.currentTime = 0; } catch (error) {}
      return true;
    }
    function play(name, loop) {
      var audio = channels[name];
      if (!audio) return Promise.resolve(false);
      apply(audio);
      if (typeof loop === "boolean") audio.loop = loop;
      try {
        var result = audio.play();
        return result && typeof result.then === "function" ? result.then(function() { return true; }).catch(function() { return false; }) : Promise.resolve(true);
      } catch (error) { return Promise.resolve(false); }
    }
    function playEffect(name) {
      var audio = channels[name];
      if (!audio) return Promise.resolve(false);
      pause(name, true);
      return play(name, false);
    }
    function setMuted(value) {
      muted = value === true;
      if (storage) storage.setItem("mute", muted ? "true" : "false");
      Object.keys(channels).forEach(function(name) { apply(channels[name]); });
      return muted;
    }
    function setVolume(value) {
      volume = validVolume(value);
      if (storage) storage.setItem("vol", volume);
      Object.keys(channels).forEach(function(name) { apply(channels[name]); });
      return volume;
    }
    function activateScene(nextScene) {
      if (scene === nextScene) return Promise.resolve(true);
      if (scene) pause(scene, false);
      scene = nextScene || null;
      return scene ? play(scene, true) : Promise.resolve(true);
    }
    function suspend() {
      suspendedScene = scene;
      if (scene) pause(scene, false);
    }
    function resume() {
      var next = suspendedScene;
      suspendedScene = null;
      return next ? play(next, true) : Promise.resolve(true);
    }
    function state() { return {muted: muted, volume: volume, scene: scene, suspendedScene: suspendedScene}; }

    return {register: register, play: play, playEffect: playEffect, pause: pause, activateScene: activateScene, suspend: suspend, resume: resume, setMuted: setMuted, setVolume: setVolume, state: state};
  }
  return {create: create, VOLUMES: VOLUMES.slice()};
});
