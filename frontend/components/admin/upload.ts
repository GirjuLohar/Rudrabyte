import { getAuthStatus } from "@backend/functions/auth.functions";
import { hasSupabaseClientEnv } from "@/lib/auth-client";

export const MEDIA_ACCEPT =
  "image/png,image/jpeg,image/webp,image/svg+xml,image/gif,video/mp4,video/webm";
const IMAGE_LIMIT = 10 * 1024 * 1024;
const VIDEO_LIMIT = 50 * 1024 * 1024;

/** Checks a file, then stores it in local disk storage (MilesWeb MySQL mode) or Supabase Storage. Returns what the server needs to record it. */
export async function uploadToLibrary(file: File) {
  if (!MEDIA_ACCEPT.split(",").includes(file.type))
    throw new Error("Use a PNG, JPG, WebP, GIF or SVG image, or an MP4 or WebM video.");
  const isVideo = file.type.startsWith("video/");
  if (file.size > (isVideo ? VIDEO_LIMIT : IMAGE_LIMIT))
    throw new Error(isVideo ? "Videos can be up to 50 MB." : "Images can be up to 10 MB.");
  if (file.type === "image/svg+xml") {
    const text = await file.text();
    if (/<script|\son\w+\s*=|javascript:|<foreignObject|<iframe/i.test(text))
      throw new Error("This SVG contains scripts or embedded content and can't be uploaded.");
  }

  const status = await getAuthStatus().catch(() => ({ mode: "mysql" as const, user: null }));
  if (status.mode === "supabase" && hasSupabaseClientEnv()) {
    const safe =
      file.name
        .toLowerCase()
        .replace(/[^a-z0-9.]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(-80) || "file";
    const path = `${new Date().getFullYear()}/${crypto.randomUUID()}-${safe}`;
    const { supabase } = await import("@/integrations/supabase/client");
    const { error } = await supabase.storage
      .from("media")
      .upload(path, file, { contentType: file.type, cacheControl: "3600" });
    if (error) throw new Error(`Upload failed: ${error.message}`);
    return { name: file.name.slice(0, 200), path, mime_type: file.type, size: file.size };
  }

  const body = new FormData();
  body.set("file", file);
  const res = await fetch("/api/media/upload", {
    method: "POST",
    body,
    credentials: "same-origin",
  });
  const payload = (await res.json().catch(() => ({}))) as {
    name?: string;
    path?: string;
    mime_type?: string;
    size?: number;
    error?: string;
  };
  if (!res.ok || !payload.path || !payload.name || !payload.mime_type || !payload.size) {
    throw new Error(`Upload failed: ${payload.error ?? res.statusText}`);
  }
  return {
    name: payload.name,
    path: payload.path,
    mime_type: payload.mime_type,
    size: payload.size,
  };
}

export const formatSize = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
