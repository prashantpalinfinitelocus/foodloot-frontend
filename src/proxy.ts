import { NextResponse, type NextRequest } from "next/server";

import { serverEnv } from "@/config/env.server";
import { SESSION_COOKIES } from "@/constants/auth";
import { LEGAL_ROUTES } from "@/constants/legal/routes";
import { PROTECTED_ROUTES, ROUTES } from "@/constants/routes";
import { isApiError } from "@/lib/api/server-api";
import { accessTokenExpired, markSessionExpired, setLoginRedirect, setSessionCookies } from "@/lib/auth/session-cookies";
import { clientIpFrom } from "@/lib/security/client-ip";
import { buildCsp, newNonce } from "@/lib/security/csp";
import { RateLimiter } from "@/lib/security/rate-limiter";
import { guardRequest } from "@/lib/security/request-guard";
import { isUnknownPath } from "@/lib/security/unknown-paths";
import { refreshSession } from "@/services/auth.service";

/**
 * Lets the request through to the page. The headers must be handed over explicitly: Next only passes on the changes made in
 * this proxy (the CSP nonce above all, which Next reads to put on its own scripts) when they are given here.
 */
function pass(request: NextRequest): NextResponse {
  return NextResponse.next({ request: { headers: request.headers } });
}

function toSessionExpired(request: NextRequest, secure: boolean): NextResponse {
  for (const name of Object.values(SESSION_COOKIES)) request.cookies.delete(name);
  request.cookies.set(SESSION_COOKIES.sessionExpired, "1");
  const response = pass(request);
  markSessionExpired(response.cookies, secure);
  return response;
}

/**
 * Where an address with a broken %-escape (`/%E0%A4%A`) is sent. Next can't decode it for the `[...missing]` page
 * and answers a bare "Internal Server Error" (QA B1-02), so it goes to a clean address that isn't a page instead,
 * which shows the branded not-found screen.
 */
export const MALFORMED_URL_REDIRECT = "/page-not-found";

/** The site's own pages. Anything else (without a file extension) is a missing page. */
const PAGES: ReadonlySet<string> = new Set([...Object.values(ROUTES), ...Object.values(LEGAL_ROUTES)]);

function isMalformed(pathname: string): boolean {
  try {
    decodeURIComponent(pathname);
    return false;
  } catch {
    return true;
  }
}

/**
 * An address that isn't a page: the `[...missing]` page renders the not-found screen, but only after the layout has
 * started streaming, when the status can no longer change from 200 (QA B1-03). The admin has its own routes, and
 * files (`/fonts/brand-fonts.css`) are left to Next.
 */
function isMissingPage(request: NextRequest, path: string): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  if (PAGES.has(path) || path === "/admin" || path.startsWith("/admin/") || path.startsWith("/_next/")) return false;
  return !/\.[^/]+$/.test(path);
}

/** The same response, answered with a 404: request header changes and cookies it set are kept. */
function asNotFound(request: NextRequest, response: NextResponse): NextResponse {
  if (response.headers.has("location")) return response;
  const missing = NextResponse.rewrite(request.nextUrl, { status: 404, request: { headers: request.headers } });
  for (const cookie of response.cookies.getAll()) missing.cookies.set(cookie);
  return missing;
}

let pageLimiter: RateLimiter | undefined;

/** Visitors over their allowance get 429 with Retry-After. Requests with no visitor address (probes, our own calls) are not counted. */
function limited(request: NextRequest): NextResponse | null {
  const ip = clientIpFrom(request.headers);
  if (!ip || request.method === "OPTIONS") return null;
  pageLimiter ??= new RateLimiter(serverEnv.pageRateLimits);
  const wait = pageLimiter.take(ip, request.method);
  if (!wait) return null;
  return new NextResponse("Too many requests, please slow down.", { status: 429, headers: { "Retry-After": String(wait) } });
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  // One nonce per response: Next puts it on its own scripts when the request carries the policy, and the layout puts it on
  // the analytics script (read from x-nonce).
  const nonce = newNonce();
  const csp = buildCsp(nonce, { dev: serverEnv.isDevelopment });
  request.headers.set("x-nonce", nonce);
  request.headers.set("content-security-policy", csp);

  let response: NextResponse;
  const blocked = guardRequest(request, serverEnv.allowedHosts) ?? limited(request);
  if (blocked) {
    response = blocked;
  } else if (isMalformed(request.nextUrl.pathname)) {
    response = NextResponse.redirect(new URL(MALFORMED_URL_REDIRECT, request.url));
  } else {
    const { pathname } = request.nextUrl;
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
    // Probes for files and screens that don't exist get a plain 404 before any page code (or session refresh) runs.
    if (isUnknownPath(decodeURIComponent(path))) {
      const notFound = new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
      notFound.headers.set("Content-Security-Policy", csp);
      return notFound;
    }
    const result = await session(request, path);
    response = isMissingPage(request, path) ? asNotFound(request, result) : result;
  }
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

async function session(request: NextRequest, path: string): Promise<NextResponse> {
  const access = request.cookies.get(SESSION_COOKIES.access)?.value;
  const refresh = request.cookies.get(SESSION_COOKIES.refresh)?.value;
  const isProtected = PROTECTED_ROUTES.includes(path);
  const isApp = path === ROUTES.landing || isProtected;
  const secure = serverEnv.secureCookies;

  // The menu screens' addresses are for signed-in users only: anyone else lands on `/`, which shows the landing
  // page, the sign-up intro still to finish, or the session-expired notice.
  if (isProtected && ((!access && !refresh) || request.cookies.has(SESSION_COOKIES.introPending))) {
    const target = new URL(ROUTES.landing, request.url);
    // A tagged link (a web push, a campaign) keeps its tags, or its visit would be counted as direct.
    for (const [name, value] of request.nextUrl.searchParams) {
      if (name.startsWith("utm_")) target.searchParams.set(name, value);
    }
    const response = NextResponse.redirect(target);
    // Remember where they were headed, so logging in lands there instead of on Home.
    if (!access && !refresh) setLoginRedirect(response.cookies, `${path}${request.nextUrl.search}`, secure);
    return response;
  }

  if (access && !accessTokenExpired(access)) return pass(request);
  if (!refresh) {
    if (isApp && request.cookies.has(SESSION_COOKIES.hadSession)) return toSessionExpired(request, secure);
    return pass(request);
  }

  try {
    const session = await refreshSession(refresh, clientIpFrom(request.headers));
    request.cookies.set(SESSION_COOKIES.access, session.accessToken);
    request.cookies.set(SESSION_COOKIES.refresh, session.refreshToken);
    const response = pass(request);
    setSessionCookies(response.cookies, session, secure);
    return response;
  } catch (error) {
    if (isApiError(error) && error.isUnauthorized) {
      return toSessionExpired(request, secure);
    }
    return pass(request);
  }
}

export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|images/|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico|mp4|webm|woff2?)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
