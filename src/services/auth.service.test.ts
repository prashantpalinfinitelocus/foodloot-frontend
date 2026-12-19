// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { BACKEND_TEST_URL, server } from "../../tests/msw/server";

import { refreshSession } from "./auth.service";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const session = (token: string) => ({
  access_token: `access-${token}`,
  access_expires_at: "2026-12-02T10:15:00Z",
  refresh_token: `next-${token}`,
  refresh_expires_at: "2027-01-01T00:00:00Z",
  needs_profile: false,
  user: { id: "u1", mobile: "9876543210", profile_completed: true },
});

describe("refreshSession", () => {
  it("sends one POST /auth/refresh for requests sharing a refresh token", async () => {
    let calls = 0;
    server.use(
      http.post(`${BACKEND_TEST_URL}/auth/refresh`, () => {
        calls += 1;
        return HttpResponse.json({ success: true, data: session("a") });
      }),
    );

    const [first, second] = await Promise.all([refreshSession("refresh-a"), refreshSession("refresh-a")]);

    expect(calls).toBe(1);
    expect(first.refreshToken).toBe("next-a");
    expect(await refreshSession("refresh-a")).toBe(second);
    expect(calls).toBe(1);
  });

  it("does not keep a failed refresh: the next call tries again", async () => {
    let calls = 0;
    server.use(
      http.post(`${BACKEND_TEST_URL}/auth/refresh`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ success: false, error: { code: "INTERNAL", message: "x" } }, { status: 500 })
          : HttpResponse.json({ success: true, data: session("b") });
      }),
    );

    await expect(refreshSession("refresh-b")).rejects.toThrow();
    expect((await refreshSession("refresh-b")).accessToken).toBe("access-b");
    expect(calls).toBe(2);
  });
});
