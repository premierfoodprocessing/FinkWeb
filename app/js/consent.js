// Google Consent Mode v2 for Fink
// Manages user privacy choices and controls ad personalization/tracking

var CONSENT_KEY = "finkConsentMode";
var CONSENT_DECISION_KEY = "finkConsentDecision";

function initGoogleConsentMode() {
  // Set default consent state (deny all until user decides)
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    'analytics_storage': 'denied',
    'ad_storage': 'denied',
    'ad_personalization': 'denied',
    'functionality_storage': 'denied',
    'personalization_storage': 'denied'
  });

  // Check if user already made a decision
  var savedConsent = localStorage.getItem(CONSENT_DECISION_KEY);
  if (savedConsent) {
    applyConsentDecision(savedConsent === 'true');
  }
}

function applyConsentDecision(userConsents) {
  // Save the decision even when an analytics provider is unavailable. The
  // banner's persistence must never depend on a third-party script loading.
  localStorage.setItem(CONSENT_DECISION_KEY, userConsents ? 'true' : 'false');
  localStorage.setItem(CONSENT_KEY, new Date().toISOString());
  if (typeof window.gtag !== "function") return;
  if (userConsents) {
    // User consented - enable analytics and ads
    window.gtag('consent', 'update', {
      'analytics_storage': 'granted',
      'ad_storage': 'granted',
      'ad_personalization': 'granted',
      'functionality_storage': 'granted',
      'personalization_storage': 'granted'
    });
    console.log("Consent granted - analytics and ads enabled");
  } else {
    // User declined - minimal data collection only
    window.gtag('consent', 'update', {
      'analytics_storage': 'denied',
      'ad_storage': 'denied',
      'ad_personalization': 'denied',
      'functionality_storage': 'denied',
      'personalization_storage': 'denied'
    });
    console.log("Consent denied - minimal data collection only");
  }
}

function getUserConsentStatus() {
  var decision = localStorage.getItem(CONSENT_DECISION_KEY);
  return decision ? decision === 'true' : null; // null = not yet decided
}

function clearConsentDecision() {
  localStorage.removeItem(CONSENT_DECISION_KEY);
  localStorage.removeItem(CONSENT_KEY);
  console.log("Consent decision cleared - user can decide again");
}

function showConsentBanner() {
  var banner = document.getElementById("consent-banner");
  if (banner && getUserConsentStatus() === null) {
    banner.style.display = "block";
  }
}

function closeConsentBanner() {
  var banner = document.getElementById("consent-banner");
  if (banner) {
    banner.style.display = "none";
  }
}

// Initialize on load
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", function() {
    initGoogleConsentMode();
    showConsentBanner();
  });
}
