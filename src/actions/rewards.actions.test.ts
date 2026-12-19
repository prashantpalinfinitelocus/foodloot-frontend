// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { BACKEND_TEST_URL, server } from "../../tests/msw/server";

import { claimRewardAction } from "./rewards.actions";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const KEY = "0f8fad5b-d9cb-469f-a165-70867728950e";

function rejectClaim(status: number, code: string) {
  server.use(
    http.post(`${BACKEND_TEST_URL}/rewards/r1/claim`, () =>
      HttpResponse.json({ success: false, error: { code, message: "x" } }, { status }),
    ),
  );
}

describe("claimRewardAction", () => {
  it.each([
    [409, "SOLD_OUT", "SOLD_OUT"],
    [409, "INSUFFICIENT_COINS", "NOT_ENOUGH_POINTS"],
    [409, "LOOT_LOCKED", "NOT_ENOUGH_POINTS"],
    [409, "LOOT_ALREADY_CLAIMED", "ALREADY_CLAIMED"],
    [409, "CLAIM_LIMIT_REACHED", "LIMIT_REACHED"],
    [409, "REWARD_UNAVAILABLE", "UNAVAILABLE"],
    [409, "CAMPAIGN_ENDED", "CAMPAIGN_ENDED"],
    [404, "NOT_FOUND", "UNAVAILABLE"],
    [500, "INTERNAL", "SERVICE_ERROR"],
  ])("maps a %i %s from the backend to %s", async (status, backendCode, code) => {
    rejectClaim(status, backendCode);
    const result = await claimRewardAction("r1", KEY);
    expect(result).toMatchObject({ ok: false, error: { code } });
  });

  it("rejects a call without a session (the backend answers 401)", async () => {
    rejectClaim(401, "UNAUTHORIZED");
    expect(await claimRewardAction("r1", KEY)).toMatchObject({ ok: false, error: { code: "SESSION_EXPIRED" } });
  });
});
