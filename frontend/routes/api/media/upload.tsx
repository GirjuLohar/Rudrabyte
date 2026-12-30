import { createFileRoute } from "@tanstack/react-router";

// Authenticated upload endpoint for MilesWeb local disk media storage.
export const Route = createFileRoute("/api/media/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleMediaUploadRequest } = await import("@backend/api/media-upload");
        return handleMediaUploadRequest(request);
      },
    },
  },
});
