// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LOGIN_REDIRECT_COOKIE, SESSION_COOKIES } from "@/constants/auth";

const jar = new Map<string, string>();
const set = vi.fn();
vi.mock("next/headers", () => ({
  cookies: async () => ({ set, get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined) }),
}));
const redirect = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/config/env.server", () => ({ serverEnv: { secureCookies: false } }));
const verifyOtp = vi.hoisted(() => vi.fn());
vi.mock("@/services/auth.service", () => ({ logout: vi.fn(), requestOtp: vi.fn(), verifyOtp }));
vi.mock("@/services/profile.service", () => ({ completeOnboarding: vi.fn() }));

import { finishIntroAction, verifyOtpAction } from "./auth.actions";

describe("finishIntroAction", () => {
  beforeEach(() => {
    jar.clear();
    set.mockClear();
    redirect.mockClear();
  });

  it("goes to Home after logging in again from the logged-out screen, whichever page the session ended on", async () => {
    jar.set(LOGIN_REDIRECT_COOKIE, "/wallet");
    await finishIntroAction(true);
    expect(redirect).toHaveBeenCalledWith("/");
    expect(set).toHaveBeenCalledWith(LOGIN_REDIRECT_COOKIE, "", expect.objectContaining({ maxAge: 0 }));
    expect(set).toHaveBeenCalledWith(SESSION_COOKIES.sessionExpired, "", expect.objectContaining({ maxAge: 0 }));
  });

  it("returns the page the visitor was headed to before logging in, and forgets it", async () => {
    jar.set(LOGIN_REDIRECT_COOKIE, "/wallet");
    expect(await finishIntroAction()).toBe("/wallet");
    expect(set).toHaveBeenCalledWith(LOGIN_REDIRECT_COOKIE, "", expect.objectContaining({ maxAge: 0 }));
  });

  it("ignores a stored value that isn't a signed-in page of this site", async () => {
    jar.set(LOGIN_REDIRECT_COOKIE, "//evil.test");
    expect(await finishIntroAction()).toBeNull();
  });

  it("returns null when nothing was stored", async () => {
    expect(await finishIntroAction()).toBeNull();
  });
});

describe("verifyOtpAction", () => {
  beforeEach(() => {
    set.mockClear();
    verifyOtp.mockResolvedValue({
      accessToken: "a",
      accessExpiresAt: "2030-01-01T00:00:00Z",
      refreshToken: "r",
      refreshExpiresAt: "2030-01-01T00:00:00Z",
      needsProfile: false,
      user: { id: "u1" },
    });
  });

  // Another tab may have cleared (or set) the logged-out marker since this screen was drawn.
  it("keeps the logged-out screen under the intro when logging in again from it", async () => {
    await verifyOtpAction("9876543210", "123456", true);
    expect(set).toHaveBeenCalledWith(SESSION_COOKIES.sessionExpired, "1", expect.anything());
  });

  it("keeps the landing page under the intro when logging in from there", async () => {
    await verifyOtpAction("9876543210", "123456");
    expect(set).toHaveBeenCalledWith(SESSION_COOKIES.sessionExpired, "", expect.objectContaining({ maxAge: 0 }));
  });
});
