// @vitest-environment node
import { http, HttpResponse } from "msw";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

import { LOGIN_REDIRECT_COOKIE, SESSION_COOKIES } from "@/constants/auth";

import { BACKEND_TEST_URL, server } from "../tests/msw/server";

import { MALFORMED_URL_REDIRECT, proxy } from "./proxy";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

function request(cookies: Record<string, string>, path = "/") {
  const req = new NextRequest(new URL(path, "http://localhost:3000"));
  for (const [name, value] of Object.entries(cookies)) req.cookies.set(name, value);
  return req;
}

const setCookie = (response: Response, name: string) =>
  response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${name}=`));

describe("proxy", () => {
  it("lets a request with an access token through untouched", async () => {
    const response = await proxy(request({ [SESSION_COOKIES.access]: "access-1" }));
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("hands the CSP and its nonce to the page render on every way through", async () => {
    const nonceOf = (r: Response) => r.headers.get("x-middleware-request-x-nonce");
    const withAccess = await proxy(request({ [SESSION_COOKIES.access]: "access-1" }));
    const signedOut = await proxy(request({}));
    for (const response of [withAccess, signedOut]) {
      expect(nonceOf(response)).toBeTruthy();
      expect(response.headers.get("x-middleware-request-content-security-policy")).toContain(`'nonce-${nonceOf(response)}'`);
      expect(response.headers.get("content-security-policy")).toContain(`'nonce-${nonceOf(response)}'`);
    }
  });

  it("lets a signed-out visitor through to the landing page", async () => {
    const response = await proxy(request({}));
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("refreshes an expired access token before the page renders", async () => {
    server.use(
      http.post(`${BACKEND_TEST_URL}/auth/refresh`, () =>
        HttpResponse.json({
          success: true,
          data: {
            access_token: "access-new",
            access_expires_at: "2099-01-01T00:00:00Z",
            refresh_token: "refresh-new",
            refresh_expires_at: "2099-02-01T00:00:00Z",
            needs_profile: false,
            user: { id: "u1", mobile: "9876543210" },
          },
        }),
      ),
    );

    const response = await proxy(request({ [SESSION_COOKIES.refresh]: "refresh-proxy-ok" }));

    expect(setCookie(response, SESSION_COOKIES.access)).toContain("access-new");
    expect(setCookie(response, SESSION_COOKIES.access)).toContain("HttpOnly");
    expect(setCookie(response, SESSION_COOKIES.refresh)).toContain("refresh-new");
  });

  it("ends a session the backend rejects and marks it expired", async () => {
    server.use(
      http.post(`${BACKEND_TEST_URL}/auth/refresh`, () =>
        HttpResponse.json({ success: false, error: { code: "TOKEN_INVALID", message: "x" } }, { status: 401 }),
      ),
    );

    const response = await proxy(request({ [SESSION_COOKIES.refresh]: "refresh-proxy-revoked" }));

    expect(setCookie(response, SESSION_COOKIES.refresh)).toMatch(/Max-Age=0/);
    expect(setCookie(response, SESSION_COOKIES.sessionExpired)).toContain(`${SESSION_COOKIES.sessionExpired}=1`);
  });

  it("shows the logged-out screen to a browser that was signed in and lost its cookies", async () => {
    const response = await proxy(request({ [SESSION_COOKIES.hadSession]: "1" }));
    expect(setCookie(response, SESSION_COOKIES.sessionExpired)).toContain(`${SESSION_COOKIES.sessionExpired}=1`);
  });

  it.each(["/wallet", "/profile", "/how-to-participate", "/help", "/faqs", "/rewards", "/wallet/"])(
    "sends a signed-out visitor from %s to the landing page",
    async (path) => {
      const response = await proxy(request({}, path));
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe("http://localhost:3000/");
    },
  );

  it("remembers the page a signed-out visitor was headed to, so log-in can land there", async () => {
    const response = await proxy(request({}, "/wallet"));
    expect(setCookie(response, LOGIN_REDIRECT_COOKIE)).toContain(`${LOGIN_REDIRECT_COOKIE}=%2Fwallet`);
  });

  it("keeps a campaign link's tags, and nothing else, on the way to the landing page", async () => {
    const response = await proxy(request({}, "/wallet?utm_source=push&utm_campaign=3&id=r1"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/?utm_source=push&utm_campaign=3");
  });

  it("sends a visitor still finishing the sign-up intro from a menu screen to the landing page", async () => {
    const response = await proxy(request({ [SESSION_COOKIES.access]: "a", [SESSION_COOKIES.introPending]: "1" }, "/wallet"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });

  it("lets a signed-in user open a menu screen's address", async () => {
    const response = await proxy(request({ [SESSION_COOKIES.access]: "access-1" }, "/profile"));
    expect(response.headers.get("location")).toBeNull();
    expect(response.status).toBe(200);
  });

  it("marks a lost session expired on a menu screen's address too", async () => {
    server.use(
      http.post(`${BACKEND_TEST_URL}/auth/refresh`, () =>
        HttpResponse.json({ success: false, error: { code: "TOKEN_INVALID", message: "x" } }, { status: 401 }),
      ),
    );
    const response = await proxy(request({ [SESSION_COOKIES.refresh]: "refresh-proxy-revoked-2" }, "/wallet"));
    expect(setCookie(response, SESSION_COOKIES.sessionExpired)).toContain(`${SESSION_COOKIES.sessionExpired}=1`);
  });
  describe("addresses that aren't pages", () => {
    it("sends a malformed address to the not-found page instead of a raw server error (B1-02)", async () => {
      const response = await proxy(request({}, "/%E0%A4%A"));
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(`http://localhost:3000${MALFORMED_URL_REDIRECT}`);
    });

    it.each(["/qr/INVALID-123", "/rewards/does-not-exist-999", MALFORMED_URL_REDIRECT])(
      "answers %s with a 404, keeping the address (B1-03)",
      async (path) => {
        const response = await proxy(request({}, path));
        expect(response.status).toBe(404);
        expect(response.headers.get("x-middleware-rewrite")).toBe(`http://localhost:3000${path}`);
      },
    );

    it.each(["/", "/terms-of-use", "/fonts/brand-fonts.css", "/admin/login", "/admin/rewards/r1"])(
      "leaves %s alone",
      async (path) => {
        const response = await proxy(request({}, path));
        expect(response.status).toBe(200);
        expect(response.headers.get("x-middleware-rewrite")).toBeNull();
      },
    );

    it.each(["/.env", "/package.json", "/foo.txt", "/admin/nope", "/.git/HEAD", "/backup.sql", "/%2eenv"])(
      "answers %s with a bare 404, no page rendered",
      async (path) => {
        const response = await proxy(request({}, path));
        expect(response.status).toBe(404);
        expect(response.headers.get("x-middleware-rewrite")).toBeNull();
        expect(await response.text()).toBe("");
      },
    );

    it.each(["/.well-known/security.txt", "/firebase-messaging-sw.js", "/admin/vouchers/check/b1"])("serves %s", async (path) => {
      expect((await proxy(request({}, path))).status).toBe(200);
    });

    it("keeps the refreshed session cookies on a missing page", async () => {
      server.use(
        http.post(`${BACKEND_TEST_URL}/auth/refresh`, () =>
          HttpResponse.json({
            success: true,
            data: {
              access_token: "access-missing",
              access_expires_at: "2099-01-01T00:00:00Z",
              refresh_token: "refresh-missing",
              refresh_expires_at: "2099-02-01T00:00:00Z",
              needs_profile: false,
              user: { id: "u1", mobile: "9876543210" },
            },
          }),
        ),
      );
      const response = await proxy(request({ [SESSION_COOKIES.refresh]: "refresh-proxy-missing" }, "/nope"));
      expect(response.status).toBe(404);
      expect(setCookie(response, SESSION_COOKIES.access)).toContain("access-missing");
    });

    it("does not answer a form post to an unknown address with a 404", async () => {
      const req = new NextRequest(new URL("/nope", "http://localhost:3000"), { method: "POST" });
      const response = await proxy(req);
      expect(response.status).toBe(200);
    });
  });
});
