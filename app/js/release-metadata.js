/* Authoritative runtime release metadata for Finklinks.
 * Source of truth: /release-metadata.json (keep in sync).
 * Do not invent versions or mark unreleased builds as published.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkReleaseMetadata = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var meta = {
    appName: "Finklinks",
    productVersion: "1.0.11",
    androidVersionCode: 10011,
    buildIdentifier: "2026_10_21_08:25:19",
    releaseChannel: "production",
    buildType: "development",
    releaseDate: null,
    releaseState: "built",
    sourceOfTruth: "release-metadata.json",
    /* "auto" detects at runtime (Cordova/native-webview => Android, else Web).
     * Build systems may set an explicit "Web" or "Android" value. */
    platform: "auto"
  };

  function detectPlatform() {
    if (meta.platform === "Web" || meta.platform === "Android") return meta.platform;
    if (typeof window !== "undefined") {
      if (window.FINK_BUILD_PLATFORM === "Web" || window.FINK_BUILD_PLATFORM === "Android") return window.FINK_BUILD_PLATFORM;
      if (window.cordova || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return "Android";
      var ua = String((window.navigator && window.navigator.userAgent) || "");
      if (/Android/i.test(ua) && /wv|Version\/\d+\.\d+.*Chrome\/\d+\.\d+\.\d+\.\d+ Mobile/i.test(ua)) return "Android";
    }
    return "Web";
  }

  function formatBuildTimestamp(stamp) {
    var m = String(stamp || "").match(/^(\d{4})_(\d{2})_(\d{2})_(\d{2}):(\d{2}):(\d{2})$/);
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
    if (isNaN(d.getTime())) return null;
    var months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    return months[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear() + " " + m[4] + ":" + m[5] + ":" + m[6] + " UTC";
  }

  function buildDateDisplay() {
    var formatted = formatBuildTimestamp(meta.buildIdentifier);
    return formatted ? formatted : "Not available";
  }

  function releaseDateDisplay() {
    if (meta.releaseDate) return String(meta.releaseDate);
    return "Not published";
  }

  function displayDate() {
    // Honest: formal release date when published; otherwise "Not published".
    return releaseDateDisplay();
  }

  function buildType() {
    if (typeof window !== "undefined" && (window.FINK_BUILD_TYPE === "DEBUG" || window.FINK_BUILD_TYPE === "release" || window.FINK_BUILD_TYPE === "development")) {
      return window.FINK_BUILD_TYPE;
    }
    if (meta.buildType === "DEBUG" || meta.buildType === "release" || meta.buildType === "development") return meta.buildType;
    return "development";
  }

  function summary() {
    return {
      appName: meta.appName,
      productVersion: meta.productVersion,
      androidVersionCode: meta.androidVersionCode,
      platform: detectPlatform(),
      buildIdentifier: meta.buildIdentifier,
      buildDate: buildDateDisplay(),
      releaseDate: releaseDateDisplay(),
      displayDate: displayDate(),
      releaseChannel: meta.releaseChannel,
      buildType: buildType(),
      releaseState: meta.releaseState
    };
  }

  return {
    metadata: meta,
    detectPlatform: detectPlatform,
    buildType: buildType,
    formatBuildTimestamp: formatBuildTimestamp,
    buildDateDisplay: buildDateDisplay,
    releaseDateDisplay: releaseDateDisplay,
    displayDate: displayDate(),
    summary: summary
  };
});
