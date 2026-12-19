// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

const redeemCode = vi.fn();
const getCodeStatus = vi.fn();

vi.mock("@/services/code.service", async () => {
  class CodeRejectedError extends Error {
    constructor(
      public readonly code: string,
      public readonly triesLeft?: number,
    ) {
      super(code);
    }
  }
  return { CodeRejectedError, redeemCode: (...a: unknown[]) => redeemCode(...a), getCodeStatus: (...a: unknown[]) => getCodeStatus(...a) };
});

import { checkCodeAction, submitCodeAction } from "./code.actions";

const { CodeRejectedError } = await import("@/services/code.service");

const KEY = "0123456789abcdef-key";

beforeEach(() => {
  redeemCode.mockReset();
  getCodeStatus.mockReset();
});

describe("submitCodeAction", () => {
  it("passes the tries left of a wrong code to the form", async () => {
    redeemCode.mockRejectedValue(new CodeRejectedError("INVALID", 2));
    expect(await submitCodeAction("X", KEY)).toMatchObject({ ok: false, error: { code: "INVALID", triesLeft: 2 } });
  });

  it("reports a slow Mix Code check as PENDING", async () => {
    redeemCode.mockRejectedValue(new CodeRejectedError("PENDING"));
    expect(await submitCodeAction("X", KEY)).toMatchObject({ ok: false, error: { code: "PENDING" } });
  });
});

describe("campaign over", () => {
  it("maps the backend's CAMPAIGN_ENDED conflict so the form can close instead of retrying", async () => {
    redeemCode.mockRejectedValueOnce(new ApiError("x", 409, "/u", { error: { code: "CAMPAIGN_ENDED" } }));
    expect(await submitCodeAction("X", KEY)).toMatchObject({ ok: false, error: { code: "CAMPAIGN_ENDED" } });
  });
});

describe("checkCodeAction", () => {
  it("returns the outcome of the pending code", async () => {
    getCodeStatus.mockResolvedValue({ pointsAdded: 10, newBalance: 10, lootUnlocked: false });
    expect(await checkCodeAction(KEY)).toEqual({ ok: true, data: { pointsAdded: 10, newBalance: 10, lootUnlocked: false } });
    expect(getCodeStatus).toHaveBeenCalledWith(KEY);
  });

  it("refuses a malformed key without calling the backend", async () => {
    expect(await checkCodeAction("../x")).toMatchObject({ ok: false, error: { code: "SERVICE_ERROR" } });
    expect(getCodeStatus).not.toHaveBeenCalled();
  });

  it("maps a 503 to a retryable service error and a lapsed session to SESSION_EXPIRED", async () => {
    getCodeStatus.mockRejectedValueOnce(new ApiError("x", 503, "/u", {}));
    expect(await checkCodeAction(KEY)).toMatchObject({ error: { code: "SERVICE_ERROR" } });
    getCodeStatus.mockRejectedValueOnce(new ApiError("x", 401, "/u", {}));
    expect(await checkCodeAction(KEY)).toMatchObject({ error: { code: "SESSION_EXPIRED" } });
  });
});
