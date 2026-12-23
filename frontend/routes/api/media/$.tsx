import { createFileRoute } from "@tanstack/react-router";

// Route wrapper — actual media streaming logic lives in backend/api/media.ts.
export const Route = createFileRoute("/api/media/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { handleMediaRequest } = await import("@backend/api/media");
        return handleMediaRequest(request, params._splat ?? "");
      },
    },
  },
});
