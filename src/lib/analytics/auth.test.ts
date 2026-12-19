import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { trackOtpFailed, trackOtpRequestFailed, trackOtpVerified } from "./auth";
import { clearUser } from "./gtag";

const gtag = vi.fn();

beforeEach(() => {
  gtag.mockReset();
  window.gtag = gtag;
});
afterEach(() => {
  clearUser();
  delete window.gtag;
});

it.each([
  ["INVALID_MOBILE", "invalid_number"],
  ["TOO_MANY_ATTEMPTS", "too_many_requests"],
  ["SERVICE_ERROR", "service_error"],
] as const)("reports an OTP request refused with %s as %s", (code, reason) => {
  trackOtpRequestFailed(code);
  expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "otp_request_failed", expect.objectContaining({ failure_reason: reason }));
});

it.each([
  ["OTP_INVALID", "wrong"],
  ["OTP_EXPIRED", "expired"],
  ["TOO_MANY_ATTEMPTS", "too_many_attempts"],
] as const)("reports an OTP refused with %s as %s", (code, reason) => {
  trackOtpFailed(code);
  expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "otp_failed", expect.objectContaining({ failure_reason: reason }));
});

it("doesn't call a service error a wrong OTP", () => {
  trackOtpFailed("SERVICE_ERROR");
  expect(gtag).not.toHaveBeenCalled();
});

it.each([
  [true, "new"],
  [false, "returning"],
])("names the user before the log-in event (new: %s)", (isNewUser, userType) => {
  trackOtpVerified({ isNewUser, userId: "user-1" });
  expect(gtag.mock.calls).toEqual([
    ["set", { user_id: "user-1" }],
    ["set", "user_properties", { user_type: userType }],
    ["event", "otp_verified", expect.objectContaining({ user_type: userType, login_method: "otp" })],
  ]);
});
