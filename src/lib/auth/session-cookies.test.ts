// @vitest-environment node
import { describe, expect, it } from "vitest";

import { SESSION_COOKIES } from "@/constants/auth";

import {
  clearSessionCookies,
  accessTokenExpired,
  markSessionExpired,
  setSessionCookies,
  type CookieWriter,
  type SessionCookieOptions,
} from "./session-cookies";

function jar() {
  const cookies = new Map<string, { value: string; options: SessionCookieOptions }>();
  const writer: CookieWriter = { set: (name, value, options) => cookies.set(name, { value, options }) };
  return { cookies, writer };
}

const session = {
  accessToken: "access-1",
  accessExpiresAt: "2026-12-02T10:15:00Z",
  refreshToken: "refresh-1",
  refreshExpiresAt: "2027-01-01T00:00:00Z",
  needsProfile: false,
  user: { id: "u1", mobile: "9876543210", profileCompleted: true },
};

describe("session cookies", () => {
  it("stores both tokens httpOnly as browser-session cookies (no expiry date), and marks the browser as signed in", () => {
    const { cookies, writer } = jar();
    setSessionCookies(writer, session, true);

    const access = cookies.get(SESSION_COOKIES.access);
    expect(access?.value).toBe("access-1");
    expect(access?.options).toMatchObject({ httpOnly: true, sameSite: "lax", secure: true, path: "/" });
    // No expires or maxAge: closing the browser ends the login. The tokens expire on the server.
    expect(access?.options.expires).toBeUndefined();
    expect(access?.options.maxAge).toBeUndefined();
    expect(cookies.get(SESSION_COOKIES.refresh)?.options.expires).toBeUndefined();
    expect(cookies.get(SESSION_COOKIES.refresh)?.options.maxAge).toBeUndefined();
    expect(cookies.get(SESSION_COOKIES.hadSession)?.value).toBe("1");
  });

  it("clears every session cookie on logout", () => {
    const { cookies, writer } = jar();
    clearSessionCookies(writer, false);
    for (const name of Object.values(SESSION_COOKIES)) {
      expect(cookies.get(name)).toMatchObject({ value: "", options: { maxAge: 0 } });
    }
  });

  it("ends an expired session but sets the marker that shows the logged-out screen", () => {
    const { cookies, writer } = jar();
    markSessionExpired(writer, false);
    expect(cookies.get(SESSION_COOKIES.access)?.options.maxAge).toBe(0);
    expect(cookies.get(SESSION_COOKIES.refresh)?.options.maxAge).toBe(0);
    expect(cookies.get(SESSION_COOKIES.sessionExpired)?.value).toBe("1");
  });

  describe("accessTokenExpired", () => {
    const jwt = (exp: number) => `h.${btoa(JSON.stringify({ exp })).replace(/=+$/, "")}.s`;
    const now = Date.UTC(2026, 11, 2, 10, 0, 0);

    it("is false while the token has more than the skew left, true inside it or after it", () => {
      expect(accessTokenExpired(jwt(now / 1000 + 600), now)).toBe(false);
      expect(accessTokenExpired(jwt(now / 1000 + 20), now)).toBe(true);
      expect(accessTokenExpired(jwt(now / 1000 - 5), now)).toBe(true);
    });

    it("treats anything that is not a readable JWT as expired", () => {
      for (const junk of ["", "abc", "a.b.c", "a..c", `h.${btoa("{}")}.s`]) expect(accessTokenExpired(junk, now)).toBe(true);
    });
  });
});
