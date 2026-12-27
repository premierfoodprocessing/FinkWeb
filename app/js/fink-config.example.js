/* Copy to fink-config.js for a local or deployment-specific configuration.
 * Never put server-side secrets in this browser-loaded file.
 */
(function (root) {
  "use strict";
  root.FINK_MONETIZATION = Object.assign({
    workerUrl: "",
    paystackPublicKey: "",
    customerEmail: "",
    rewardedAdUnitId: ""
  }, root.FINK_MONETIZATION || {});
})(typeof globalThis !== "undefined" ? globalThis : this);
