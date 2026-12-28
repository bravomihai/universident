import { readRequestBytes } from "@/lib/api/request-body";

// Reports can contain private URLs, query strings and script samples. Keep only a
// bounded diagnostic per directive per minute per process, with no request data.
const allowed = new Set([
  "script-src", "script-src-elem", "script-src-attr", "style-src", "img-src", "font-src",
  "connect-src", "object-src", "base-uri", "form-action", "frame-ancestors", "frame-src", "worker-src",
]);
const lastLogged = new Map<string, number>();

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] === "application/csp-report") {
    try {
      const report = JSON.parse(new TextDecoder().decode(await readRequestBytes(request, 16_384)));
      const directive = report?.["csp-report"]?.["effective-directive"];
      const now = Date.now();
      if (allowed.has(directive) && now - (lastLogged.get(directive) ?? 0) >= 60_000) {
        lastLogged.set(directive, now);
        console.warn("CSP report received", directive);
      }
    } catch {
      // Ignore oversized, malformed or incomplete reports.
    }
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
