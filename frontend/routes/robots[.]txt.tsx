import { createFileRoute } from "@tanstack/react-router";

// Route wrapper — actual robots.txt logic lives in backend/api/robots.ts.
export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { handleRobotsRequest } = await import("@backend/api/robots");
        return handleRobotsRequest(request);
      },
    },
  },
});
