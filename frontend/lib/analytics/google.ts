import { googleAnalyticsId } from "./config";
import { hasConsent } from "./consent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let loaded = false;

/** Loads GA4 only when an ID is configured and consent has been granted. */
export function loadGoogleAnalytics() {
  if (typeof window === "undefined" || loaded) return;
  if (!googleAnalyticsId || !hasConsent()) return;
  loaded = true;

  const script = document.createElement("script");
  script.async = true;
  script.defer = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", googleAnalyticsId, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
}

export function gaEvent(name: string, params: Record<string, string | number>) {
  if (!googleAnalyticsId || !hasConsent()) return;
  window.gtag?.("event", name, params);
}
