import { NextResponse, type NextRequest } from "next/server";
import { robotsHeader } from "@/lib/seo/config";
import { PublicRequestLimiter, publicReadLimitResponse } from "@/lib/security/public-request-limit";

const publicRequestLimiter = new PublicRequestLimiter();

// Authentication and ownership stay in server pages and API handlers.
// This cheap, per-process guard runs before public reads reach PostgreSQL.
export function proxy(request: NextRequest) {
  const limited = publicReadLimitResponse(request, publicRequestLimiter, process.env.PUBLIC_REQUEST_IP_HEADER);
  if (limited) return limited;
  const isPage = !request.nextUrl.pathname.startsWith("/api/");
  const response = isPage ? pageResponse(request) : NextResponse.next();
  const robots = robotsHeader(request.nextUrl.pathname, request.headers.get("host") ?? "");
  if (robots) response.headers.set("X-Robots-Tag", robots);
  return response;
}

function pageResponse(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "report-uri /api/csp-report",
  ].join("; ");
  const headers = new Headers(request.headers);
  // Next extracts the nonce from the internal request. Only report violations to the browser.
  headers.set("Content-Security-Policy", policy);
  headers.set("x-nonce", nonce);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy-Report-Only", policy);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
