import { authenticateRequest } from "@backend/lib/auth-middleware.server";
import { requireStaff } from "@backend/lib/audit.server";
import {
  ALLOWED_MEDIA_TYPES,
  IMAGE_SIZE_LIMIT,
  VIDEO_SIZE_LIMIT,
  saveLocalMediaFile,
} from "@backend/lib/media-storage.server";
import { PROJECT_ROLES } from "@backend/shared/cms/schema";

/**
 * Authenticated local disk upload endpoint used in MilesWeb MySQL mode.
 * Validates session + staff role, file MIME allowlist, size limit, SVG safety,
 * and magic bytes before writing into `MEDIA_STORAGE_DIR`.
 */
export async function handleMediaUploadRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  try {
    const auth = await authenticateRequest(request);
    await requireStaff(auth, PROJECT_ROLES);

    const formData = await request.formData();
    const entry = formData.get("file");
    if (!(entry instanceof File)) {
      return Response.json({ error: "No file provided." }, { status: 400 });
    }
    if (!ALLOWED_MEDIA_TYPES.has(entry.type)) {
      return Response.json(
        { error: "Use a PNG, JPG, WebP, GIF or SVG image, or an MP4 or WebM video." },
        { status: 400 },
      );
    }
    const maxBytes = entry.type.startsWith("video/") ? VIDEO_SIZE_LIMIT : IMAGE_SIZE_LIMIT;
    if (entry.size < 1 || entry.size > maxBytes) {
      return Response.json(
        {
          error: entry.type.startsWith("video/")
            ? "Videos can be up to 50 MB."
            : "Images can be up to 10 MB.",
        },
        { status: 400 },
      );
    }

    const bytes = Buffer.from(await entry.arrayBuffer());
    const saved = await saveLocalMediaFile(entry.name || "file", entry.type, bytes);
    return Response.json(saved, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    if (message.startsWith("Unauthorized")) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (message === "Forbidden") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("handleMediaUploadRequest failed:", message);
    return Response.json({ error: message }, { status: 400 });
  }
}
