/* Initializes optional avatar video manager.
 * - Assigns starter hero collection on first launch (persisted).
 * - Starts background download of assigned collection (non-blocking) when allowed.
 * - Performs due manifest update checks (non-blocking).
 * - Never auto-downloads during gameplay; no blocking UI.
 * - Avatar selection triggers version-aware selective synchronisation:
 *   downloads only missing or outdated videos for the selected avatar;
 *   leaves current videos untouched; never blocks gameplay.
 */
(function () {
  "use strict";
  function init() {
    try {
      if (!window.FinkContentManager || !window.FinkContentStore) return;
      if (!window.FinkContentManagerInstance) {
        var monetization = (typeof window !== "undefined" && window.FINK_MONETIZATION) || {};
        var contentCfg = (typeof window !== "undefined" && window.FINK_CONTENT) || {};
        var contentApiBaseUrl = String(contentCfg.contentApiBaseUrl || "");
        if (!contentApiBaseUrl && contentCfg.useEntitlementWorkerForContent === true) contentApiBaseUrl = String(monetization.workerUrl || "");
        var contentSession = null;
        if (contentApiBaseUrl && window.FinkEntitlementSession) {
          try { contentSession = window.FinkEntitlementSession.create({ baseUrl: contentApiBaseUrl, storage: window.localStorage }); } catch (e) { contentSession = null; }
        }
        window.FinkContentManagerInstance = window.FinkContentManager.create({ contentSession: contentSession, contentApiBaseUrl: contentApiBaseUrl });
        window.FinkContentManager.resolveMediaUrl = window.FinkContentManagerInstance.resolveMediaUrl.bind(window.FinkContentManagerInstance);
      }
      var manager = window.FinkContentManagerInstance;
      if (window.FinkContentUi && !window.FinkContentUiInstance) {
        window.FinkContentUiInstance = window.FinkContentUi.create({ manager: manager, document: document });
        if (window.FinkContentUiInstance.render) window.FinkContentUiInstance.render();
      }

      // Startup: assign starter and start background download when allowed.
      // Deferred so app rendering is not blocked.
      setTimeout(function () {
        try {
          var p = manager.maybeBackgroundStartup ? manager.maybeBackgroundStartup() : Promise.resolve();
          Promise.resolve(p).catch(function () {});
        } catch (e) {}
      }, 0);

      // Periodic/due manifest checks (lightweight, non-blocking).
      setTimeout(function () {
        try {
          var p = manager.checkForUpdatesIfDue ? manager.checkForUpdatesIfDue(6 * 60 * 60 * 1000) : Promise.resolve();
          Promise.resolve(p).then(function (r) {
            var prefs = manager.getPreferences ? manager.getPreferences() : {};
            if (!r || !r.updates || !r.updates.length) return;
            if (prefs.autoUpdate) {
              if (prefs.wifiOnly && manager.networkAllowsLargeDownload && !manager.networkAllowsLargeDownload()) return;
              return manager.applyUpdates ? manager.applyUpdates() : null;
            }
          }).catch(function () {});
        } catch (e) {}
      }, 3000);

      // Avatar selection -> version-aware selective synchronisation.
      // Reuses the existing download pipeline (staging -> size+sha256 verify ->
      // activate), so only missing/outdated files are downloaded and the
      // previous working version is kept until the replacement passes.
      var lastSyncedAppearance = "";
      function showAvatarSyncNotice(text, ms) {
        var el = document.getElementById("refactor-avatar-sync-notice");
        if (!el) {
          el = document.createElement("div");
          el.id = "refactor-avatar-sync-notice";
          el.className = "refactor_app_note";
          el.style.position = "fixed";
          el.style.bottom = "10px";
          el.style.left = "50%";
          el.style.transform = "translateX(-50%)";
          el.style.zIndex = "100";
          el.style.padding = "8px 12px";
          el.style.borderRadius = "8px";
          el.style.background = "rgba(7,30,45,.9)";
          el.style.color = "#f4fbff";
          el.style.fontSize = "13px";
          el.style.pointerEvents = "none";
          document.body.appendChild(el);
        }
        el.textContent = text;
        el.style.display = "block";
        if (ms && ms > 0) {
          clearTimeout(window.__avatarSyncNoticeTimer);
          window.__avatarSyncNoticeTimer = setTimeout(function () { el.style.display = "none"; }, ms);
        }
      }
      function activeAppearanceId() {
        if (!window.FinkHeroStore) return "";
        var hero = window.FinkHeroStore.create().active();
        return hero && hero.appearanceId ? hero.appearanceId : "";
      }
      function syncActiveAvatar() {
        var appearance = activeAppearanceId();
        if (!appearance || appearance === lastSyncedAppearance) return;
        lastSyncedAppearance = appearance;
        if (!manager.syncAvatarVideos) return;
        manager.syncAvatarVideos(appearance, function (ev) {
          if (!ev) return;
          if (ev.type === "avatar-sync-start") {
            showAvatarSyncNotice("Downloading avatar videos (" + ev.pending + "/" + ev.assetCount + ")...");
          } else if (ev.type === "avatar-sync-up-to-date") {
            showAvatarSyncNotice("Avatar videos already up to date.", 2000);
          } else if (ev.type === "collection-progress") {
            showAvatarSyncNotice("Downloading avatar videos: " + (ev.completed || 0) + "/" + (ev.total || 0));
          }
        }).then(function (result) {
          if (!result) return;
          if (result.upToDate) {
            showAvatarSyncNotice("Avatar videos already up to date.", 2000);
          } else if (result.downloaded > 0) {
            showAvatarSyncNotice("Avatar videos ready (" + result.downloaded + " downloaded).", 3000);
          } else {
            showAvatarSyncNotice("Avatar videos ready.", 2000);
          }
        }).catch(function (err) {
          showAvatarSyncNotice("Avatar video download failed: " + String(err && err.message || err) + ". Gameplay is unaffected.", 5000);
          lastSyncedAppearance = ""; // allow retry on next selection
        });
      }
      document.addEventListener("fink:hero-changed", function () {
        setTimeout(syncActiveAvatar, 0);
      });
    } catch (e) {
      console.warn("Optional avatar video manager init failed", e);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
