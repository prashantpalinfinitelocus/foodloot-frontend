import { describe, expect, it } from "vitest";

import { SESSION_COOKIES } from "@/constants/auth";

import { readAppSession } from "./app-session";

const jar = (...names: string[]) => ({ get: (name: string) => (names.includes(name) ? { value: "1" } : undefined) });

describe("readAppSession", () => {
  it("shows the app to a signed-in user", () => {
    expect(readAppSession(jar(SESSION_COOKIES.access))).toBe("app");
    expect(readAppSession(jar(SESSION_COOKIES.refresh))).toBe("app");
  });

  it("shows the landing page to a visitor, and to a new user still in the sign-up intro", () => {
    expect(readAppSession(jar())).toBe("landing");
    expect(readAppSession(jar(SESSION_COOKIES.access, SESSION_COOKIES.introPending))).toBe("landing");
  });

  it("shows the session-expired notice once the session is gone", () => {
    expect(readAppSession(jar(SESSION_COOKIES.sessionExpired))).toBe("expired");
    expect(readAppSession(jar(SESSION_COOKIES.sessionExpired, SESSION_COOKIES.access))).toBe("app");
  });

  it("ignores cookies just cleared: while an action redraws the page they are still listed, empty", () => {
    const cleared = (kept: string[]) => ({ get: (name: string) => ({ value: kept.includes(name) ? "1" : "" }) });
    expect(readAppSession(cleared([SESSION_COOKIES.access, SESSION_COOKIES.introPending]))).toBe("landing");
    expect(readAppSession(cleared([SESSION_COOKIES.access]))).toBe("app");
    expect(readAppSession(cleared([]))).toBe("landing");
  });
});
