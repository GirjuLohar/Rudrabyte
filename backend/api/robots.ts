/**
 * robots.txt is served dynamically so the Sitemap line always points at the
 * configured production site URL (falling back to the serving host).
 * Private areas are never indexable.
 */
function baseUrl(requestUrl: string) {
  const configured = process.env["SITE_URL"]?.trim() || process.env["VITE_SITE_URL"]?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return new URL(requestUrl).origin;
}

export function handleRobotsRequest(request: Request): Response {
  const base = baseUrl(request.url);
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /dashboard",
    "Disallow: /dashboard/",
    "Disallow: /auth",
    "Disallow: /reset-password",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
