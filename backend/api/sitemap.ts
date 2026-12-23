import { loadSitemapPaths } from "@backend/lib/cms/public.server";

/** Public, indexable routes only — never dashboard or auth routes. */
const staticPaths: { path: string; priority: string; changefreq: string }[] = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/services", priority: "0.9", changefreq: "monthly" },
  { path: "/about", priority: "0.7", changefreq: "monthly" },
  { path: "/projects", priority: "0.7", changefreq: "weekly" },
  { path: "/case-studies", priority: "0.6", changefreq: "monthly" },
  { path: "/blog", priority: "0.7", changefreq: "weekly" },
  { path: "/quote", priority: "0.8", changefreq: "monthly" },
  { path: "/faqs", priority: "0.5", changefreq: "monthly" },
  { path: "/contact", priority: "0.8", changefreq: "monthly" },
  { path: "/privacy", priority: "0.3", changefreq: "yearly" },
  { path: "/terms", priority: "0.3", changefreq: "yearly" },
];

function baseUrl(requestUrl: string) {
  const configured = process.env["SITE_URL"] ?? process.env["VITE_SITE_URL"];
  if (configured) return configured.replace(/\/$/, "");
  return new URL(requestUrl).origin;
}

export async function handleSitemapRequest(request: Request): Promise<Response> {
  const base = baseUrl(request.url);
  const entries = [
    ...staticPaths,
    ...(await loadSitemapPaths().catch(() => [])).map((e) => ({
      path: e.path,
      priority: e.path.startsWith("/services/") ? "0.8" : "0.6",
      changefreq: "monthly",
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) =>
      `  <url>\n    <loc>${base}${e.path}</loc>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`,
  )
  .join("\n")}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
