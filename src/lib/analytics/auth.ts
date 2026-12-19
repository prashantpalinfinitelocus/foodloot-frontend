import type { AnalyticsEvents } from "@/types/analytics";
import type { AuthErrorCode, OtpVerifyResult } from "@/types/auth";

import { identifyUser, setUserProperties, trackEvent } from "./gtag";

/** The sheet's reason for an OTP request that was turned down. */
function otpRequestFailure(code: AuthErrorCode): AnalyticsEvents["otp_request_failed"]["failure_reason"] {
  if (code === "INVALID_MOBILE") return "invalid_number";
  return code === "TOO_MANY_ATTEMPTS" ? "too_many_requests" : "service_error";
}

export function trackOtpRequestFailed(code: AuthErrorCode): void {
  trackEvent("otp_request_failed", { failure_reason: otpRequestFailure(code) });
}

/** The user is known from here on, so the event itself already carries their ID. */
export function trackOtpVerified({ isNewUser, userId }: OtpVerifyResult): void {
  const userType = isNewUser ? "new" : "returning";
  identifyUser(userId);
  setUserProperties({ user_type: userType });
  trackEvent("otp_verified", { user_type: userType, login_method: "otp" });
}

const OTP_FAILURES: Partial<Record<AuthErrorCode, AnalyticsEvents["otp_failed"]["failure_reason"]>> = {
  OTP_INVALID: "wrong",
  OTP_EXPIRED: "expired",
  TOO_MANY_ATTEMPTS: "too_many_attempts",
};

/** Only for an OTP that was turned down: a service error says nothing about the OTP. */
export function trackOtpFailed(code: AuthErrorCode): void {
  const reason = OTP_FAILURES[code];
  if (reason) trackEvent("otp_failed", { failure_reason: reason });
}
