// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

import { BACKEND_TEST_URL, server } from "../../tests/msw/server";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "access-1" }) }),
}));

import { CodeRejectedError, getCodeAllowance, getCodeStatus, redeemCode } from "./code.service";

const redeem = (data: object) => http.post(`${BACKEND_TEST_URL}/codes/redeem`, () => HttpResponse.json({ success: true, data }));

describe("redeemCode", () => {
  it("returns the Points and balance of a valid code and sends the Idempotency-Key", async () => {
    let key: string | null = null;
    server.use(
      http.post(`${BACKEND_TEST_URL}/codes/redeem`, async ({ request }) => {
        key = request.headers.get("idempotency-key");
        expect(await request.json()).toEqual({ code: "ABCDE12345" });
        return HttpResponse.json({
          success: true,
          data: {
            result: "valid", coins_earned: 410, balance: 8030, loot_unlocked: true, replayed: false,
          },
        });
      }),
    );
    await expect(redeemCode("ABCDE12345", "key-1")).resolves.toEqual({
      pointsAdded: 410,
      newBalance: 8030,
      lootUnlocked: true,
    });
    expect(key).toBe("key-1");
  });


  it.each([
    ["invalid", "INVALID"],
    ["ineligible", "INELIGIBLE"],
    ["used", "ALREADY_USED"],
    ["limit", "DAILY_LIMIT"],
    ["locked", "LOCKED"],
    ["confirming", "PENDING"],
  ])("rejects a %s result as %s", async (result, code) => {
    server.use(redeem({ result, coins_earned: 0, balance: 0, loot_unlocked: false, replayed: false }));
    const error = await redeemCode("ABCDE12345", "key-3").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CodeRejectedError);
    expect(error).toMatchObject({ code });
  });

  it("lets a failed request through as an ApiError", async () => {
    server.use(
      http.post(`${BACKEND_TEST_URL}/codes/redeem`, () =>
        HttpResponse.json({ success: false, error: { code: "SERVICE_UNAVAILABLE", message: "later" } }, { status: 503 }),
      ),
    );
    const error = await redeemCode("ABCDE12345", "key-4").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503 });
  });

  it("carries the 24 hour block of the 5th rejected attempt", async () => {
    server.use(redeem({ result: "used", tries_left: 0, retry_after_seconds: 86_400 }));
    await expect(redeemCode("ABCDE12345", "key-6")).rejects.toMatchObject({
      code: "ALREADY_USED",
      triesLeft: 0,
      retryAfterSeconds: 86_400,
    });
  });

  it("carries the tries left of a wrong code", async () => {
    server.use(redeem({ result: "invalid", tries_left: 3 }));
    await expect(redeemCode("ABCDE12345", "key-5")).rejects.toMatchObject({ code: "INVALID", triesLeft: 3 });
  });
});

describe("getCodeStatus", () => {
  const status = (key: string, data: object) =>
    http.get(`${BACKEND_TEST_URL}/codes/redeem/${key}`, () => HttpResponse.json({ success: true, data }));

  it("keeps saying PENDING while Mix Code has not answered", async () => {
    server.use(status("key-6", { result: "confirming" }));
    await expect(getCodeStatus("key-6")).rejects.toMatchObject({ code: "PENDING" });
  });

  it("returns the Points once the code is confirmed", async () => {
    server.use(status("key-7", { result: "valid", coins_earned: 20, balance: 30, loot_unlocked: false }));
    await expect(getCodeStatus("key-7")).resolves.toEqual({ pointsAdded: 20, newBalance: 30, lootUnlocked: false });
  });

  it("lets a technical failure through as an ApiError", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/codes/redeem/key-8`, () =>
        HttpResponse.json({ success: false, error: { code: "SERVICE_UNAVAILABLE", message: "later" } }, { status: 503 }),
      ),
    );
    await expect(getCodeStatus("key-8")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("getCodeAllowance", () => {
  it("reads today's tries and a running block", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/codes/allowance`, () =>
        HttpResponse.json({ success: true, data: { valid_used: 1, valid_limit: 2, tries_left: 0, retry_after_seconds: 7200 } }),
      ),
    );
    await expect(getCodeAllowance()).resolves.toEqual({ validUsed: 1, triesLeft: 0, retryAfterSeconds: 7200 });
  });

  it("has no block to report while entry is open", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/codes/allowance`, () =>
        HttpResponse.json({ success: true, data: { valid_used: 0, valid_limit: 2, tries_left: 5 } }),
      ),
    );
    await expect(getCodeAllowance()).resolves.toEqual({ validUsed: 0, triesLeft: 5 });
  });
});
