import { createFileRoute } from "@tanstack/react-router";

// Route wrapper — actual sitemap.xml logic lives in backend/api/sitemap.ts.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { handleSitemapRequest } = await import("@backend/api/sitemap");
        return handleSitemapRequest(request);
      },
    },
  },
});
