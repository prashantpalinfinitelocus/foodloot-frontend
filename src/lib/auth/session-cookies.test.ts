// @vitest-environment node
import { describe, expect, it } from "vitest";

import { SESSION_COOKIES } from "@/constants/auth";

import {
  clearSessionCookies,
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
  it("stores both tokens httpOnly, the access cookie expiring 30 s early, and marks the browser as signed in", () => {
    const { cookies, writer } = jar();
    setSessionCookies(writer, session, true);

    const access = cookies.get(SESSION_COOKIES.access);
    expect(access?.value).toBe("access-1");
    expect(access?.options).toMatchObject({ httpOnly: true, sameSite: "lax", secure: true, path: "/" });
    expect(access?.options.expires?.toISOString()).toBe("2026-12-02T10:14:30.000Z");
    expect(cookies.get(SESSION_COOKIES.refresh)?.options.expires?.toISOString()).toBe("2027-01-01T00:00:00.000Z");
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
});
