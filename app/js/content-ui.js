/* Optional avatar video settings UI.
 * Player-facing: 5 hero collections. Behind the scenes: per-video assets.
 * Player-controlled downloads/updates. No blocking, no auto-download on gameplay.
 */
(function (root, factory) {
  var api = factory(root.FinkContentManager);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkContentUi = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (managerApi) {
  "use strict";

  function create(options) {
    options = options || {};
    var manager = options.manager || (managerApi && managerApi.create ? managerApi.create(options.managerOptions || {}) : null);
    var doc = options.document || (typeof document !== "undefined" ? document : null);
    if (!manager || !doc) return { ok: false };

    function $(id) { return doc.getElementById(id); }
    var statusEl = $("refactor-content-status");
    var listEl = $("refactor-content-list");
    var remindersBtn = $("refactor-content-reminders");
    var refreshBtn = $("refactor-content-refresh");
    var autoUpdateBtn = $("refactor-content-autoupdate");
    var wifiOnlyBtn = $("refactor-content-wifionly");
    var notificationsBtn = $("refactor-content-notifications");
    var checkUpdatesBtn = $("refactor-content-check-updates");

    function setStatus(text) { if (statusEl) statusEl.textContent = text; }
    function fmtBytes(n) {
      n = Number(n || 0);
      if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
      if (n >= 1024) return (n / 1024).toFixed(1) + " KB";
      return n + " B";
    }
    function friendlyErrorMessage(err) {
      var msg = String(err && err.message || err || "Unknown error");
      var m = msg.match(/^http-(\d+)$/);
      if (m) {
        var code = m[1];
        if (code === "404") return "The video file is not available on the server right now. Please try again later.";
        if (code === "401" || code === "403") return "Access to the video file was denied. Please try again later.";
        if (code === "0") return "Could not reach the server. Check your connection and try again.";
        return "The server could not deliver the video (error " + code + "). Please try again later.";
      }
      if (/hash-mismatch|size-mismatch|verify/.test(msg)) return "The downloaded video failed verification and was not installed. Please try again.";
      if (/network|fetch|failed to fetch|connection/.test(msg)) return "Could not reach the server. Check your connection and try again.";
      return msg;
    }

    function syncPrefButtons() {
      var prefs = manager.getPreferences ? manager.getPreferences() : { reminders: "off", autoUpdate: true, wifiOnly: false, notifications: false };
      if (remindersBtn) { var on = prefs.reminders === "on"; remindersBtn.textContent = on ? "Reminders: On" : "Reminders: Off"; remindersBtn.setAttribute("aria-pressed", on ? "true" : "false"); }
      if (autoUpdateBtn) { autoUpdateBtn.textContent = prefs.autoUpdate ? "Auto updates: On" : "Auto updates: Off"; autoUpdateBtn.setAttribute("aria-pressed", prefs.autoUpdate ? "true" : "false"); }
      if (wifiOnlyBtn) { wifiOnlyBtn.textContent = prefs.wifiOnly ? "Wi-Fi only: On" : "Wi-Fi only: Off"; wifiOnlyBtn.setAttribute("aria-pressed", prefs.wifiOnly ? "true" : "false"); }
      if (notificationsBtn) { notificationsBtn.textContent = prefs.notifications ? "Notifications: On" : "Notifications: Off"; notificationsBtn.setAttribute("aria-pressed", prefs.notifications ? "true" : "false"); }
    }

    function render() {
      if (!listEl) return Promise.resolve();
      syncPrefButtons();
      return manager.getManifest().then(function (manifest) {
        var statuses = (manager.allCollectionStatuses ? null : null);
        return (manager.allCollectionStatuses ? manager.allCollectionStatuses() : Promise.resolve([])).then(function (items) {
          listEl.innerHTML = "";
          var installedCount = items.filter(function (i) { return i.installed; }).length;
          var assigned = manager.getAssignedCollectionId ? manager.getAssignedCollectionId() : "";
          var prefs = manager.getPreferences ? manager.getPreferences() : {};
          var wifiNote = prefs.wifiOnly ? " Wi-Fi only is on." : "";
          setStatus("Hero video collections: " + installedCount + " / " + items.length + " installed. Your assigned starter hero downloads in the background when possible. Missing videos are skipped during gameplay." + wifiNote);
          items.forEach(function (item) {
            var row = doc.createElement("div");
            row.className = "refactor_content_row";
            var label = doc.createElement("div");
            label.className = "refactor_content_label";
            var state = item.installed ? "Installed" : (item.partial ? ("Partial (" + item.installedCount + "/" + item.fileCount + ")") : "Not installed");
            if (item.assigned || item.id === assigned) state += " • Starter hero";
            label.textContent = item.name + " — " + fmtBytes(item.bytesTotal) + " — " + item.fileCount + " videos — " + state;
            row.appendChild(label);
            listEl.appendChild(row);
          });
        });
      }).catch(function (err) {
        setStatus("Optional video collections unavailable: " + friendlyErrorMessage(err));
      });
    }

    function bindPrefs() {
      function toggle(name) {
        var prefs = manager.getPreferences();
        manager.setPreference(name, !prefs[name]);
        syncPrefButtons();
      }
      if (remindersBtn) remindersBtn.addEventListener("click", function () { toggle("reminders"); setStatus(manager.getPreferences().reminders === "on" ? "Reminders enabled." : "Reminders off."); });
      if (autoUpdateBtn) autoUpdateBtn.addEventListener("click", function () { toggle("autoUpdate"); });
      if (wifiOnlyBtn) wifiOnlyBtn.addEventListener("click", function () { toggle("wifiOnly"); });
      if (notificationsBtn) notificationsBtn.addEventListener("click", function () { toggle("notifications"); if (manager.getPreferences().notifications && typeof Notification !== "undefined" && Notification.permission === "default") { try { Notification.requestPermission().catch(function(){}); } catch(e) {} } });
    }

    if (refreshBtn) refreshBtn.addEventListener("click", function () { render(); });
    if (checkUpdatesBtn) checkUpdatesBtn.addEventListener("click", function () {
      setStatus("Checking for video updates...");
      manager.checkForUpdates().then(function (result) {
        var updates = (result && result.updates) || [];
        if (!updates.length) { setStatus("No video updates found."); return; }
        var total = updates.reduce(function (n, u) { return n + (u.changedCount || 0); }, 0);
        setStatus("Updates available for " + updates.length + " collection(s) (" + total + " changed video(s)).");
        if (manager.getPreferences().autoUpdate) {
          setStatus("Applying video updates...");
          return manager.applyUpdates(function (ev) {
            setStatus("Updating " + (ev.collectionId || "") + ": " + (ev.completed || 0) + "/" + (ev.total || 0) + " videos");
          }).then(function () { setStatus("Updates installed."); return render(); });
        } else {
          setStatus("Updates available. Auto updates are off; turn Auto updates on, or press Check for updates again after enabling, to install them.");
        }
      }).catch(function (err) { setStatus("Update check failed: " + friendlyErrorMessage(err)); });
    });

    manager.on(function (ev) {
      if (!ev) return;
      if (ev.type === "installed" || ev.type === "removed" || ev.type === "collection-installed" || ev.type === "collection-removed") render();
      if (ev.type === "collection-progress") setStatus("Downloading " + ev.collectionId + ": " + ev.completed + "/" + ev.total + " videos");
      if (ev.type === "collection-error") setStatus("Download failed for " + ev.collectionId + ": " + friendlyErrorMessage(ev.error) + ". You can retry.");
      if (ev.type === "background-error") setStatus("Background download failed for " + ev.collectionId + ": " + friendlyErrorMessage(ev.error) + ".");
      if (ev.type === "update-check" && manager.getPreferences().notifications && ev.updates && ev.updates.length) {
        var msg = "Video updates available for " + ev.updates.length + " hero collection(s).";
        setStatus(msg + " Open Optional avatar videos to review.");
        try { if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification("Finklinks", { body: msg }); } catch (e) {}
      }
    });

    bindPrefs();
    syncPrefButtons();
    return { manager: manager, render: render };
  }

  return { create: create };
});
