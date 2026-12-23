/**
 * Consent storage and notification.
 * Nothing analytics-related may run unless getConsent() === "granted".
 */

const CONSENT_KEY = "rb-analytics-consent";
const CHANGE_EVENT = "rb-consent-change";
const REOPEN_EVENT = "rb-consent-reopen";

export type ConsentValue = "granted" | "denied";

export function getConsent(): ConsentValue | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function hasConsent(): boolean {
  return getConsent() === "granted";
}

export function setConsent(value: ConsentValue) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* storage unavailable — treat as a session-only choice */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: value }));
}

/** Clears the stored decision so the banner can be shown again. */
export function resetConsent() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: null }));
}

/** Asks the consent banner to reappear so the visitor can change their choice. */
export function openConsentSettings() {
  if (typeof window === "undefined") return;
  resetConsent();
  window.dispatchEvent(new Event(REOPEN_EVENT));
}

export function onConsentChange(handler: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

export function onConsentReopen(handler: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(REOPEN_EVENT, handler);
  return () => window.removeEventListener(REOPEN_EVENT, handler);
}
