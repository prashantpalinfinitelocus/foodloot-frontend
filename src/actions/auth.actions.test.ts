// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

const verifyOtp = vi.fn();
const requestOtp = vi.fn();

vi.mock("next/headers", () => ({ cookies: async () => ({ set: vi.fn(), delete: vi.fn(), get: vi.fn() }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/config/env.server", () => ({ serverEnv: { secureCookies: false } }));
vi.mock("@/services/auth.service", () => ({
  logout: vi.fn(),
  requestOtp: (...a: unknown[]) => requestOtp(...a),
  verifyOtp: (...a: unknown[]) => verifyOtp(...a),
}));
vi.mock("@/services/profile.service", () => ({ completeOnboarding: vi.fn() }));

import { requestOtpAction, verifyOtpAction } from "./auth.actions";

function apiError(status: number, error: Record<string, unknown>, retryAfter?: number): ApiError {
  return new ApiError(String(error.message), status, "/auth/otp", { success: false, error }, "HTTP", retryAfter);
}

beforeEach(() => {
  verifyOtp.mockReset();
  requestOtp.mockReset();
});

describe("verifyOtpAction error states", () => {
  it("says how many tries are left after a wrong OTP", async () => {
    verifyOtp.mockRejectedValue(apiError(400, { code: "OTP_INVALID", message: "x", attempts_left: 3 }));
    expect(await verifyOtpAction("9876543210", "123456")).toMatchObject({
      ok: false,
      error: { code: "OTP_INVALID", message: "That OTP is incorrect. 3 attempts left." },
    });
  });

  it("uses the singular for the last try", async () => {
    verifyOtp.mockRejectedValue(apiError(400, { code: "OTP_INVALID", message: "x", attempts_left: 1 }));
    expect(await verifyOtpAction("9876543210", "123456")).toMatchObject({ error: { message: "That OTP is incorrect. 1 attempt left." } });
  });

  it("tells an expired OTP apart from a wrong one", async () => {
    verifyOtp.mockRejectedValue(apiError(400, { code: "OTP_EXPIRED", message: "x" }));
    expect(await verifyOtpAction("9876543210", "123456")).toMatchObject({ error: { message: "This OTP has expired. Please request a new one." } });
  });

  it("shows the 2-hour block with the wait, from the header", async () => {
    verifyOtp.mockRejectedValue(apiError(429, { code: "OTP_BLOCKED", message: "x", retry_after_seconds: 7200 }, 7200));
    expect(await verifyOtpAction("9876543210", "123456")).toMatchObject({
      ok: false,
      error: { code: "TOO_MANY_ATTEMPTS", message: "Too many wrong attempts. Please try again in 2 hours.", retryAfterSeconds: 7200 },
    });
  });

  it("falls back to the wait in the body when the header is hidden", async () => {
    verifyOtp.mockRejectedValue(apiError(429, { code: "OTP_BLOCKED", message: "x", retry_after_seconds: 5880 }));
    expect(await verifyOtpAction("9876543210", "123456")).toMatchObject({
      error: { message: "Too many wrong attempts. Please try again in 1 hour 38 minutes." },
    });
  });
});

describe("requestOtpAction error states", () => {
  it("refuses a blocked number with the wait", async () => {
    requestOtp.mockRejectedValue(apiError(429, { code: "OTP_BLOCKED", message: "x" }, 3600));
    expect(await requestOtpAction("9876543210")).toMatchObject({
      error: {
        code: "TOO_MANY_ATTEMPTS",
        message: "Please wait 1 hour before asking for another OTP.",
        retryAfterSeconds: 3600,
      },
    });
  });

  it("shows the resend countdown for the 30-second gap", async () => {
    requestOtp.mockRejectedValue(apiError(429, { code: "OTP_RATE_LIMITED", message: "x" }, 22));
    expect(await requestOtpAction("9876543210")).toMatchObject({ error: { code: "TOO_MANY_ATTEMPTS", retryAfterSeconds: 22 } });
  });
});
