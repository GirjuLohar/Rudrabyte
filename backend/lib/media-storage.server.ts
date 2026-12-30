import { existsSync } from "node:fs";
import { mkdir, open, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";

export const ALLOWED_MEDIA_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/gif",
  "video/mp4",
  "video/webm",
]);

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export const IMAGE_SIZE_LIMIT = 10 * 1024 * 1024;
export const VIDEO_SIZE_LIMIT = 50 * 1024 * 1024;

export const SAFE_MEDIA_PATH_RE = /^[a-z0-9]+(\/[a-zA-Z0-9._-]+)+$/;

export function isSafeMediaPath(relPath: string): boolean {
  return SAFE_MEDIA_PATH_RE.test(relPath) && !relPath.includes("..");
}

export function resolveMediaRoot(): string {
  const configured = process.env["MEDIA_STORAGE_DIR"]?.trim();
  if (configured) return resolve(configured);
  const deployShared = join(homedir(), "deploys", "shared");
  if (existsSync(deployShared)) return resolve(deployShared, "media");
  const parentShared = resolve(process.cwd(), "..", "shared");
  if (existsSync(parentShared)) return resolve(parentShared, "media");
  return resolve(process.cwd(), "storage", "media");
}

export function resolveMediaAbsolutePath(relPath: string): string | null {
  if (!isSafeMediaPath(relPath)) return null;
  const root = resolveMediaRoot();
  const full = resolve(root, relPath);
  if (!full.startsWith(root + sep)) return null;
  return full;
}

export function detectMimeFromPath(relPath: string): string {
  return MIME_BY_EXT[extname(relPath).toLowerCase()] ?? "application/octet-stream";
}

function hasValidMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 4) return false;
  switch (mimeType) {
    case "image/png":
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case "image/jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case "image/gif": {
      const head = buf.subarray(0, 6).toString("ascii");
      return head === "GIF87a" || head === "GIF89a";
    }
    case "image/webp":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "video/mp4":
      return buf.length >= 8 && buf.subarray(4, 8).toString("ascii") === "ftyp";
    case "video/webm":
      return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    case "image/svg+xml": {
      const text = buf.toString("utf8");
      if (!/<svg[\s>]/i.test(text)) return false;
      if (/<script|\son\w+\s*=|javascript:|<foreignObject|<iframe/i.test(text)) return false;
      return true;
    }
    default:
      return false;
  }
}

export async function saveLocalMediaFile(
  fileName: string,
  mimeType: string,
  bytes: Buffer,
): Promise<{ name: string; path: string; mime_type: string; size: number }> {
  if (!ALLOWED_MEDIA_TYPES.has(mimeType)) {
    throw new Error("Use a PNG, JPG, WebP, GIF or SVG image, or an MP4 or WebM video.");
  }
  const isVideo = mimeType.startsWith("video/");
  const limit = isVideo ? VIDEO_SIZE_LIMIT : IMAGE_SIZE_LIMIT;
  if (bytes.length < 1 || bytes.length > limit) {
    throw new Error(isVideo ? "Videos can be up to 50 MB." : "Images can be up to 10 MB.");
  }
  if (!hasValidMagicBytes(bytes, mimeType)) {
    throw new Error(
      mimeType === "image/svg+xml"
        ? "This SVG is invalid or contains scripts or embedded content."
        : "The uploaded file content does not match its declared type.",
    );
  }
  const safeBase =
    fileName
      .toLowerCase()
      .replace(/[^a-z0-9.]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(-80) || "file";
  const relPath = `${new Date().getUTCFullYear()}/${randomUUID()}-${safeBase}`;
  const absPath = resolveMediaAbsolutePath(relPath);
  if (!absPath) throw new Error("Invalid storage path.");
  const dir = resolve(absPath, "..");
  await mkdir(dir, { recursive: true });
  await writeFile(absPath, bytes);
  return {
    name: fileName.slice(0, 200),
    path: relPath,
    mime_type: mimeType,
    size: bytes.length,
  };
}

export async function deleteLocalMediaFile(relPath: string | null | undefined): Promise<void> {
  if (!relPath) return;
  const absPath = resolveMediaAbsolutePath(relPath);
  if (!absPath) return;
  try {
    await rm(absPath, { force: true });
  } catch (err) {
    console.error("Failed to remove local media file:", err);
  }
}

export async function serveLocalMediaFile(
  request: Request,
  relPath: string,
): Promise<Response | null> {
  const absPath = resolveMediaAbsolutePath(relPath);
  if (!absPath) return null;
  let fileStat;
  try {
    fileStat = await stat(absPath);
    if (!fileStat.isFile()) return null;
  } catch {
    return null;
  }

  const total = fileStat.size;
  const contentType = detectMimeFromPath(relPath);
  const headers = new Headers({
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  });

  const rangeHeader = request.headers.get("range");
  let start = 0;
  let end = total - 1;
  let status = 200;

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const s = match[1] ? Number(match[1]) : 0;
      const e = match[2] ? Number(match[2]) : total - 1;
      if (Number.isInteger(s) && Number.isInteger(e) && s >= 0 && s <= e && s < total) {
        start = s;
        end = Math.min(e, total - 1);
        status = 206;
        headers.set("Content-Range", `bytes ${start}-${end}/${total}`);
      }
    }
  }

  const length = total === 0 ? 0 : end - start + 1;
  headers.set("Content-Length", String(length));

  const handle = await open(absPath, "r");
  try {
    const buf = Buffer.alloc(length);
    if (length > 0) {
      await handle.read(buf, 0, length, start);
    }
    return new Response(new Uint8Array(buf), { status, headers });
  } finally {
    await handle.close();
  }
}
