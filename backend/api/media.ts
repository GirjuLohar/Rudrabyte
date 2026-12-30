import { resolveDbDriver } from "@backend/db/config.server";
import { isSafeMediaPath, serveLocalMediaFile } from "@backend/lib/media-storage.server";

/**
 * Serves files from the private media library. Uploads are staff-only; this
 * address only streams them to visitors, so no storage needs to be public.
 */
export async function handleMediaRequest(request: Request, splat: string): Promise<Response> {
  if (!isSafeMediaPath(splat)) {
    return new Response("Not found", { status: 404 });
  }
  try {
    if (resolveDbDriver() === "mysql") {
      const localResponse = await serveLocalMediaFile(request, splat);
      return localResponse ?? new Response("Not found", { status: 404 });
    }

    const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.storage.from("media").createSignedUrl(splat, 120);
    if (error || !data?.signedUrl) {
      if (error) console.error("media signed URL failed:", error.message);
      return new Response("Not found", { status: 404 });
    }

    const range = request.headers.get("range");
    const upstream = await fetch(data.signedUrl, range ? { headers: { range } } : {});
    if (!upstream.ok) return new Response("Not found", { status: 404 });

    const headers = new Headers({
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      // An uploaded SVG can never run scripts, even when opened directly.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    });
    for (const name of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    console.error("handleMediaRequest failed:", error);
    return new Response("Media service unavailable", { status: 503 });
  }
}
