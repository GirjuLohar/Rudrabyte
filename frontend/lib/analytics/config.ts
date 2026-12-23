/**
 * Analytics configuration.
 * IDs are supplied through environment variables and are NOT secrets.
 * When an ID is missing or empty, that integration stays completely dormant.
 */

function readId(...keys: string[]): string | null {
  for (const key of keys) {
    const value = (import.meta.env as Record<string, string | undefined>)[key];
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
  }
  return null;
}

/** Google Analytics 4 measurement ID, e.g. G-XXXXXXXXXX. */
export const googleAnalyticsId = readId(
  "VITE_GOOGLE_ANALYTICS_ID",
  "VITE_PUBLIC_GOOGLE_ANALYTICS",
  "VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY",
);

/** Microsoft Clarity project ID. */
export const clarityId = readId("VITE_CLARITY_ID", "VITE_PUBLIC_CLARITY");

export const analyticsConfigured = Boolean(googleAnalyticsId || clarityId);
