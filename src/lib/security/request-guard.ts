import { NextResponse, type NextRequest } from "next/server";

/** Methods a page address answers. Everything else (PUT, PATCH, DELETE, TRACE...) is refused. */
const ALLOWED_METHODS = ["GET", "HEAD", "POST", "OPTIONS"] as const;

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

function hostOf(request: NextRequest): string {
  const raw = (request.headers.get("host") ?? "").toLowerCase();
  return raw.replace(/:\d+$/, "");
}

/**
 * Turns away what the site must never serve, before any page code runs:
 * - plain HTTP (the load balancer tells us through X-Forwarded-Proto) is redirected to HTTPS;
 * - a Host header that is not one of ours gets 400, so a forged Host cannot steer links, caches or redirects
 *   (an empty list switches this off, for local runs);
 * - a method no page uses gets 405.
 * Returns the response to send, or null when the request may go on.
 */
export function guardRequest(request: NextRequest, allowedHosts: readonly string[]): NextResponse | null {
  const host = hostOf(request);
  const known = allowedHosts.length === 0 || LOOPBACK.has(host) || allowedHosts.includes(host);

  if (request.headers.get("x-forwarded-proto") === "http" && known) {
    const target = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${host || allowedHosts[0]}`);
    return NextResponse.redirect(target, 308);
  }
  if (!known) return new NextResponse("Bad Request", { status: 400 });
  if (!(ALLOWED_METHODS as readonly string[]).includes(request.method)) {
    return new NextResponse("Method Not Allowed", { status: 405, headers: { Allow: ALLOWED_METHODS.join(", ") } });
  }
  return null;
}
