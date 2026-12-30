/**
 * Security response headers applied to every document/server response.
 *
 * Notes:
 * - `frame-ancestors` replaces `X-Frame-Options`. We deliberately do NOT send
 *   `X-Frame-Options: DENY/SAMEORIGIN` because it has no allow-list syntax and
 *   would break the Lovable editor preview, which embeds the app in an iframe.
 *   `frame-ancestors` gives the same clickjacking protection with an allow-list.
 * - The CSP allows exactly the third parties the app can load: Google Fonts,
 *   Google Analytics, Microsoft Clarity, Cloudflare Turnstile, and (only when
 *   Supabase env vars are configured) the Supabase backend origin.
 */

function getSupabaseOrigins(): string[] {
  const raw = process.env["SUPABASE_URL"]?.trim() || process.env["VITE_SUPABASE_URL"]?.trim() || "";
  if (!raw) return [];
  try {
    const parsed = new URL(raw);
    const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    return [parsed.origin, `${wsProtocol}//${parsed.host}`];
  } catch {
    return [];
  }
}

const LOVABLE_HOSTS = [
  "https://*.lovable.app",
  "https://*.lovable.dev",
  "https://*.lovableproject.com",
];

const ANALYTICS_SCRIPT_HOSTS = [
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://*.clarity.ms",
  "https://challenges.cloudflare.com",
];

const ANALYTICS_CONNECT_HOSTS = [
  "https://www.google-analytics.com",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
  "https://www.googletagmanager.com",
  "https://*.clarity.ms",
  "https://challenges.cloudflare.com",
];

export function buildContentSecurityPolicy(isDev: boolean): string {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'", // hydration payload + JSON-LD blocks
    ...(isDev ? ["'unsafe-eval'"] : []), // Vite dev transforms only
    ...ANALYTICS_SCRIPT_HOSTS,
    ...LOVABLE_HOSTS,
    "https://cdn.gpteng.co",
  ];

  const connectSrc = [
    "'self'",
    ...getSupabaseOrigins(),
    ...ANALYTICS_CONNECT_HOSTS,
    ...LOVABLE_HOSTS,
    ...(isDev ? ["ws:", "wss:"] : []),
  ];

  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    `connect-src ${connectSrc.join(" ")}`,
    "frame-src 'self' https://challenges.cloudflare.com",
    `frame-ancestors 'self' ${LOVABLE_HOSTS.join(" ")}`,
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function securityHeaders(isDev: boolean): Record<string, string> {
  return {
    "Content-Security-Policy": buildContentSecurityPolicy(isDev),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    ...(isDev ? {} : { "Strict-Transport-Security": "max-age=31536000; includeSubDomains" }),
  };
}
