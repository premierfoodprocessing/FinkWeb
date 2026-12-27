/* Finklinks "Report an Issue" client.
 *
 * Replicates the ChronoBible reporting solution: a dedicated in-app form,
 * server-side validation, spam protection and rate limiting, unique
 * submission/reference identification, email delivery to support with the
 * reporter's email as Reply-To, and controlled GitHub Issues creation using
 * server-side credentials (never exposed to the app).
 *
 * The app only POSTs a JSON payload to a configurable endpoint and renders
 * the server's acknowledgement or a meaningful failure message.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkReporting = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CATEGORIES = [
    { value: "bug", label: "Bug" },
    { value: "technical", label: "Technical Problem" },
    { value: "suggestion", label: "Suggestion" },
    { value: "feedback", label: "General Feedback" }
  ];

  var PLATFORM_LABELS = { Android: "Android", Web: "Web" };

  function asString(v, max) { return typeof v === "string" ? v.trim().slice(0, max) : ""; }
  function optionalString(v, max) { var s = asString(v, max); return s ? s : undefined; }
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254; }

  function getSurface() {
    if (typeof window === "undefined") return "website";
    if (window.FinkBuildPlatform === "Android" || window.cordova || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return "android";
    if (/Android/i.test(String(window.navigator && window.navigator.userAgent)) && /wv|Mobile/i.test(String(window.navigator && window.navigator.userAgent))) return "android";
    return "website";
  }

  function getSurfaceLabel(surface) {
    if (surface === "android") return "Android";
    if (surface === "website") return "Website";
    return "Web app";
  }

  function getEndpoint() {
    var explicit = typeof window !== "undefined" ? (window.FINK_REPORT_URL || "") : "";
    if (explicit) return String(explicit).replace(/\/+$/, "");
    var cfg = (typeof window !== "undefined" && window.FINK_REPORTING) || {};
    return String(cfg.endpoint || "").replace(/\/+$/, "");
  }

  function isReportingConfigured() {
    return getEndpoint().length > 0;
  }

  function getReleaseMetadata() {
    if (typeof window !== "undefined" && window.FinkReleaseMetadata && typeof window.FinkReleaseMetadata.summary === "function") {
      return window.FinkReleaseMetadata.summary();
    }
    return null;
  }

  function collectDiagnostics() {
    var meta = getReleaseMetadata() || {};
    var info = {
      appName: "Finklinks",
      productVersion: meta.productVersion || "Not available",
      platform: meta.platform || "Web",
      buildIdentifier: meta.buildIdentifier || "Not available",
      buildDate: meta.buildDate || "Not available",
      releaseDate: meta.releaseDate || "Not published",
      buildType: meta.buildType || "development",
      releaseChannel: meta.releaseChannel || "development",
      releaseState: meta.releaseState || "unpublished-development",
      userAgent: typeof navigator !== "undefined" ? String(navigator.userAgent || "") : "",
      screen: typeof screen !== "undefined" && screen ? (screen.width + "x" + screen.height) : "",
      device: typeof navigator !== "undefined" ? String((navigator.userAgent || "").slice(0, 400)) : "",
      route: typeof location !== "undefined" ? String(location.hash || "") : "",
      at: new Date().toISOString()
    };
    return info;
  }

  function buildReportPayload(input) {
    input = input || {};
    var surface = input.surface || getSurface();
    var meta = getReleaseMetadata() || {};
    var category = input.category || "bug";
    var intent = (category === "suggestion" || category === "feedback") ? "feedback" : "problem";
    var diagnostics = input.diagnostics || collectDiagnostics();
    return {
      intent: intent,
      category: category,
      surface: surface,
      message: asString(input.subject, 160),
      description: optionalString(input.description, 2000),
      expected: optionalString(input.expected, 1000),
      actual: optionalString(input.actual, 1000),
      context: optionalString(input.context, 500),
      contact: optionalString(input.email, 254),
      appVersion: meta.productVersion || (typeof __APP_RELEASE__ !== "undefined" ? __APP_RELEASE__ : "unknown"),
      platform: meta.platform || (surface === "android" ? "Android" : "Web"),
      buildIdentifier: meta.buildIdentifier || "unknown",
      buildType: meta.buildType || "development",
      releaseDate: meta.releaseDate || "Not published",
      buildDate: meta.buildDate || "unknown",
      userAgent: diagnostics.userAgent || (typeof navigator !== "undefined" ? String(navigator.userAgent || "") : ""),
      url: typeof location !== "undefined" ? String(location.href || "") : "",
      sentAt: new Date().toISOString()
    };
  }

  function submitReport(payload, options) {
    options = options || {};
    var endpoint = getEndpoint();
    if (!endpoint) {
      return Promise.resolve({
        ok: false,
        message: "Reporting is not configured on this build. Please contact support directly.",
        notConfigured: true
      });
    }
    var body = JSON.stringify(payload);
    var headers = { "Content-Type": "application/json", "Accept": "application/json" };
    return fetch(endpoint, { method: "POST", headers: headers, body: body, mode: "cors" })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.ok) {
            return {
              ok: true,
              message: (data && data.message) || "Thank you. Your report was received.",
              reference: data && data.reference,
              emailDelivered: data && data.emailDelivered,
              issueCreated: data && data.issueCreated,
              issueHeldForReview: data && data.issueHeldForReview,
              githubIssueUrl: data && data.githubIssueUrl
            };
          }
          var code = data && data.error && data.error.code ? data.error.code : ("http-" + res.status);
          var serverMessage = data && data.error && data.error.message ? data.error.message : "";
          return { ok: false, message: serverMessage || defaultMessageForCode(code, res.status), reference: data && data.reference, details: data && data.error && data.error.details };
        });
      })
      .catch(function (err) {
        if (!navigator.onLine) return { ok: false, message: "You appear to be offline. Check your connection and try again." };
        return { ok: false, message: "Could not reach the server. Check your connection and try again." };
      });
  }

  function defaultMessageForCode(code, status) {
    if (code === "rate_limited") return "Too many reports from this device in a short time. Please wait a few minutes and try again.";
    if (code === "invalid_contact") return "The email address provided is not valid.";
    if (code === "invalid_message") return "The subject is too short; please write at least 10 characters.";
    if (code === "invalid_description") return "Please describe the issue in at least 10 characters.";
    if (code === "report_delivery_failed") return "The report could not be fully delivered. Please try again later.";
    if (code === "duplicate") return "This report was already received.";
    if (code === "origin_not_allowed") return "Reporting is not available from this location.";
    if (code === "internal_error") return "An unexpected error occurred. Please try again later.";
    if (status === 413) return "The report is too large.";
    if (status === 400) return "The report could not be accepted. Please check your details and try again.";
    return "The report could not be submitted. Please try again later.";
  }

  return {
    categories: CATEGORIES,
    getSurface: getSurface,
    getSurfaceLabel: getSurfaceLabel,
    getEndpoint: getEndpoint,
    isReportingConfigured: isReportingConfigured,
    collectDiagnostics: collectDiagnostics,
    buildReportPayload: buildReportPayload,
    submitReport: submitReport,
    defaultMessageForCode: defaultMessageForCode
  };
});