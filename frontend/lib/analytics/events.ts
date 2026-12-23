import { hasConsent } from "./consent";
import { gaEvent, loadGoogleAnalytics } from "./google";
import { clarityEvent, loadClarity } from "./clarity";

export type AnalyticsEvent =
  | "contact_form_started"
  | "contact_form_submitted"
  | "contact_form_failed"
  | "whatsapp_clicked"
  | "consultation_clicked"
  | "request_quote_clicked"
  | "service_viewed"
  | "portfolio_viewed"
  | "portfolio_project_clicked"
  | "email_clicked"
  | "phone_clicked"
  | "scroll_depth"
  | "404_error";

/** Loads every configured and consented integration. Safe to call repeatedly. */
export function loadAnalytics() {
  if (!hasConsent()) return;
  loadGoogleAnalytics();
  loadClarity();
}

/**
 * Track a non-personal event.
 * Never pass names, emails, phone numbers or message content here.
 */
export function track(event: AnalyticsEvent, params: Record<string, string | number> = {}) {
  if (typeof window === "undefined" || !hasConsent()) return;
  gaEvent(event, params);
  clarityEvent(event);
}

export function trackPageView(path: string) {
  if (typeof window === "undefined" || !hasConsent()) return;
  gaEvent("page_view", { page_path: path });
}
