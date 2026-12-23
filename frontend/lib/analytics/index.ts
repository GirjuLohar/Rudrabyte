/**
 * Consent-gated analytics.
 *
 *   config   — IDs from environment (never hardcoded, never secrets)
 *   consent  — the visitor's stored choice
 *   google   — Google Analytics 4 loader
 *   clarity  — Microsoft Clarity loader
 *   events   — the approved event vocabulary
 *
 * Nothing loads and no event fires unless an ID is configured AND
 * the visitor has granted consent.
 */
export { googleAnalyticsId, clarityId, analyticsConfigured } from "./config";
export {
  getConsent,
  hasConsent,
  setConsent,
  resetConsent,
  openConsentSettings,
  onConsentChange,
  onConsentReopen,
  type ConsentValue,
} from "./consent";
export { loadAnalytics, track, trackPageView, type AnalyticsEvent } from "./events";
export { useScrollDepth } from "./use-scroll-depth";
