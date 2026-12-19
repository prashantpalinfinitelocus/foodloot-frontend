"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { serverEnv } from "@/config/env.server";
import { AUTH_API_ERRORS, LOGIN_REDIRECT_COOKIE, SESSION_COOKIES } from "@/constants/auth";
import { ROUTES } from "@/constants/routes";
import { isApiError } from "@/lib/api/server-api";
import { safeLoginRedirect } from "@/lib/auth/login-redirect";
import {
  clearIntroPending,
  clearLoginRedirect,
  clearSessionCookies,
  clearSessionExpired,
  markSessionExpired,
  setIntroPending,
  setSessionCookies,
  setSessionExpired,
} from "@/lib/auth/session-cookies";
import { formatCountdown, formatWait } from "@/lib/utils/format";
import { logout, requestOtp, verifyOtp } from "@/services/auth.service";
import { completeOnboarding } from "@/services/profile.service";
import type { ActionResult } from "@/types/action";
import type {
  AuthErrorCode,
  OtpRequestResult,
  OtpVerifyResult,
  RegistrationInput,
} from "@/types/auth";
import {
  isValidEmail,
  isValidMobile,
  isValidName,
  isValidOtp,
  onlyDigits,
} from "@/lib/utils/validation";

type AuthResult<T> = ActionResult<T, AuthErrorCode>;
type AuthFailure = Extract<AuthResult<never>, { ok: false }>;

const SERVICE_ERROR = {
  code: "SERVICE_ERROR",
  message: "Something went wrong. Please try again in a moment.",
} as const;

const SESSION_EXPIRED = {
  code: "SESSION_EXPIRED",
  message: "Your session has expired. Please log in again.",
} as const;

const INVALID_MOBILE = {
  code: "INVALID_MOBILE",
  message: "Enter a valid 10-digit mobile number.",
} as const;

const OTP_INVALID = {
  code: "OTP_INVALID",
  message: "That OTP is incorrect. Please check it and try again.",
} as const;

const OTP_EXPIRED = {
  code: "OTP_EXPIRED",
  message: "This OTP has expired. Please request a new one.",
} as const;

function otpBlocked(retryAfterSeconds?: number): AuthFailure {
  return {
    ok: false,
    error: {
      code: "TOO_MANY_ATTEMPTS",
      message: retryAfterSeconds
        ? `Too many wrong attempts. Please try again in ${formatWait(retryAfterSeconds)}.`
        : "Too many wrong attempts. Please try again later.",
      retryAfterSeconds,
    },
  };
}

function wrongOtp(attemptsLeft?: number): AuthFailure {
  if (attemptsLeft === undefined) return { ok: false, error: OTP_INVALID };
  return {
    ok: false,
    error: {
      code: "OTP_INVALID",
      message: `That OTP is incorrect. ${attemptsLeft} ${attemptsLeft === 1 ? "attempt" : "attempts"} left.`,
    },
  };
}

function tooManyAttempts(retryAfterSeconds?: number): AuthFailure {
  return {
    ok: false,
    error: {
      code: "TOO_MANY_ATTEMPTS",
      message: retryAfterSeconds
        ? `Too many attempts. Try again in ${formatCountdown(retryAfterSeconds)}.`
        : "Too many attempts. Please try again in a little while.",
      retryAfterSeconds,
    },
  };
}

/** 429 on "send OTP": one request per 30 seconds and five per hour per number. */
function otpRequestWait(retryAfterSeconds?: number): AuthFailure {
  return {
    ok: false,
    error: {
      code: "TOO_MANY_ATTEMPTS",
      message: retryAfterSeconds
        ? `Please wait ${formatWait(retryAfterSeconds)} before asking for another OTP.`
        : "Please wait a little before asking for another OTP.",
      retryAfterSeconds,
    },
  };
}

export async function requestOtpAction(rawMobile: string): Promise<AuthResult<OtpRequestResult>> {
  const mobile = onlyDigits(rawMobile);
  if (!isValidMobile(mobile)) return { ok: false, error: INVALID_MOBILE };
  try {
    return { ok: true, data: await requestOtp(mobile) };
  } catch (error) {
    if (!isApiError(error)) return { ok: false, error: SERVICE_ERROR };
    if (error.status === 400) return { ok: false, error: INVALID_MOBILE };
    if (error.code === "OTP_BLOCKED" || error.isRateLimited) return otpRequestWait(error.waitSeconds);
    if (error.status === 503) {
      return {
        ok: false,
        error: {
          code: "OTP_UNAVAILABLE",
          message: "We couldn't send the OTP right now. Please try again in a few minutes.",
        },
      };
    }
    return { ok: false, error: SERVICE_ERROR };
  }
}

/**
 * Logs in. Setting cookies redraws the page under the pop-up, so the marker is set to match the screen the log-in was
 * started on (`relogin`: the logged-out one), whatever another tab did to it since. Otherwise the page would swap to
 * the other screen, taking the pop-up and its intro with it, and leave a signed-in user on the landing page.
 */
export async function verifyOtpAction(
  rawMobile: string,
  otp: string,
  relogin = false,
): Promise<AuthResult<OtpVerifyResult>> {
  const mobile = onlyDigits(rawMobile);
  if (!isValidMobile(mobile)) return { ok: false, error: INVALID_MOBILE };
  if (!isValidOtp(otp)) return { ok: false, error: OTP_INVALID };

  try {
    const session = await verifyOtp(mobile, otp);
    const store = await cookies();
    setSessionCookies(store, session, serverEnv.secureCookies);
    setIntroPending(store, serverEnv.secureCookies);
    if (relogin) setSessionExpired(store, serverEnv.secureCookies);
    else clearSessionExpired(store, serverEnv.secureCookies);
    return { ok: true, data: { isNewUser: session.needsProfile, userId: session.user.id } };
  } catch (error) {
    if (!isApiError(error)) return { ok: false, error: SERVICE_ERROR };
    if (error.code === "OTP_BLOCKED") return otpBlocked(error.waitSeconds);
    if (error.isRateLimited) return tooManyAttempts(error.waitSeconds);
    if (error.status === 400) {
      if (error.code === "OTP_EXPIRED") return { ok: false, error: OTP_EXPIRED };
      if (error.code === "OTP_INVALID") return wrongOtp(error.attemptsLeft);
      const mobileRejected = error.code === AUTH_API_ERRORS.invalidInput && /mobile/i.test(error.serverMessage ?? "");
      return { ok: false, error: mobileRejected ? INVALID_MOBILE : OTP_INVALID };
    }
    return { ok: false, error: SERVICE_ERROR };
  }
}

/**
 * Ends the sign-in intro. Returns the page the user was headed to before logging in (validated), else null. Logging in
 * again from the logged-out screen (`relogin`) always goes to Home, whichever page the session ended on.
 */
export async function finishIntroAction(relogin = false): Promise<string | null> {
  const store = await cookies();
  const target = safeLoginRedirect(store.get(LOGIN_REDIRECT_COOKIE)?.value);
  clearIntroPending(store, serverEnv.secureCookies);
  clearSessionExpired(store, serverEnv.secureCookies);
  clearLoginRedirect(store, serverEnv.secureCookies);
  if (relogin) redirect(ROUTES.landing);
  return target;
}

export async function expireSessionAction(): Promise<void> {
  markSessionExpired(await cookies(), serverEnv.secureCookies);
}

export async function dismissSessionExpiredAction(): Promise<void> {
  clearSessionExpired(await cookies(), serverEnv.secureCookies);
}

export async function logoutAction(): Promise<never> {
  const store = await cookies();
  const refreshToken = store.get(SESSION_COOKIES.refresh)?.value;
  if (refreshToken) {
    try {
      await logout(refreshToken);
    } catch {
    }
  }
  clearSessionCookies(store, serverEnv.secureCookies);
  redirect(ROUTES.landing);
}

export async function registerAction(input: RegistrationInput): Promise<AuthResult<null>> {
  const name = input.name.trim();
  const mobile = onlyDigits(input.mobile);
  const email = input.email?.trim() || undefined;

  if (!name || !isValidName(name) || !isValidMobile(mobile) || (email && !isValidEmail(email)) || !input.acceptedTerms) {
    return {
      ok: false,
      error: { code: "INVALID_DETAILS", message: "Please check your details and try again." },
    };
  }

  try {
    await completeOnboarding({ name, mobile, email, acceptedTerms: true });
    return { ok: true, data: null };
  } catch (error) {
    if (!isApiError(error)) return { ok: false, error: SERVICE_ERROR };
    if (error.status === 409) return { ok: true, data: null };
    if (error.status === 400) {
      return {
        ok: false,
        error: { code: "INVALID_DETAILS", message: "Please check your details and try again." },
      };
    }
    if (error.status === 401) return { ok: false, error: SESSION_EXPIRED };
    return { ok: false, error: SERVICE_ERROR };
  }
}
