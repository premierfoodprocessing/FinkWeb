/* Fink public web configuration (publishable values only).
 * No secrets. Real payment/ad entitlements are intentionally NOT configured
 * for the public website until production Worker/Paystack settings are approved.
 */
(function (root) {
  "use strict";
  root.FINK_MONETIZATION = Object.assign({
    workerUrl: "",
    paystackPublicKey: "",
    customerEmail: "",
    rewardedAdUnitId: ""
  }, root.FINK_MONETIZATION || {});
  root.FINK_CONTENT = Object.assign({
    avatarVideosBaseUrl: "https://finklinks.com.ng/videos/"
  }, root.FINK_CONTENT || {});
  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FINK_MONETIZATION;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
