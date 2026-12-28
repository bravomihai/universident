import { sanitizationVersion } from "./sanitize";

export function photoNotFound() {
  return new Response(null, {
    status: 404,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}

export function photoResponse(bytes: Uint8Array | null, cache?: {
  request: Request;
  id: string;
  updatedAt: Date;
  small: boolean;
  isPublic: boolean;
}) {
  if (!bytes) return photoNotFound();
  const headers = new Headers({
    "Cache-Control": cache?.isPublic ? "public, no-cache, must-revalidate" : "private, no-store",
    "Content-Type": "image/webp",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
    Vary: "Cookie",
  });
  if (cache) {
    // Never revalidate a copy of the pre-sanitization bytes.
    const etag = `"safe-${sanitizationVersion}-${cache.id}-${cache.updatedAt.getTime()}${cache.small ? "-thumb" : ""}"`;
    headers.set("ETag", etag);
    if (cache.isPublic && cache.request.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers });
    }
  }
  headers.set("Content-Length", String(bytes.byteLength));
  return new Response(Uint8Array.from(bytes).buffer, { headers });
}
