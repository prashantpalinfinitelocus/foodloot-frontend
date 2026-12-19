"use server";

import { isApiError } from "@/lib/api/server-api";
import { CodeRejectedError, getCodeAllowance, getCodeStatus, redeemCode } from "@/services/code.service";
import type { ActionResult } from "@/types/action";
import type { CodeAllowance, CodeErrorCode, CodeSubmitResult } from "@/types/code";

const MESSAGES: Record<CodeErrorCode, string> = {
  INVALID: "Oops! Code is invalid. Try again",
  ALREADY_USED: "This code has already been used.",
  INELIGIBLE: "This code isn't part of Food Loot. Check the pack and try another code.",
  DAILY_LIMIT: "Oops! You've hit today's limit",
  LOCKED: "No tries left. Code entry reopens in 24 hours.",
  SERVICE_ERROR: "We couldn't validate your code. Try again later.",
  PENDING: "Still confirming. Don't re-enter it.",
  SESSION_EXPIRED: "Your session has expired. Please log in again.",
  NOT_ALLOWED: "Codes can't be added to this account right now.",
  CAMPAIGN_ENDED: "Food Loot has ended. Code entry is closed.",
};

const IDEMPOTENCY_KEY = /^[A-Za-z0-9-]{16,64}$/;

const fail = (code: CodeErrorCode, triesLeft?: number, retryAfterSeconds?: number) => ({
  ok: false as const,
  error: {
    code,
    message: MESSAGES[code],
    ...(triesLeft === undefined ? {} : { triesLeft }),
    ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
  },
});

function toCodeError(error: unknown): { code: CodeErrorCode; triesLeft?: number; retryAfterSeconds?: number } {
  if (error instanceof CodeRejectedError) {
    return { code: error.code, triesLeft: error.triesLeft, retryAfterSeconds: error.retryAfterSeconds };
  }
  if (!isApiError(error)) return { code: "SERVICE_ERROR" };
  if (error.status === 400) return { code: "INVALID" };
  if (error.status === 401) return { code: "SESSION_EXPIRED" };
  if (error.status === 403) return { code: "NOT_ALLOWED" };
  if (error.status === 409 && error.code === "CAMPAIGN_ENDED") return { code: "CAMPAIGN_ENDED" };
  return { code: "SERVICE_ERROR" };
}

const toResult = async (check: () => Promise<CodeSubmitResult>): Promise<ActionResult<CodeSubmitResult, CodeErrorCode>> => {
  try {
    return { ok: true, data: await check() };
  } catch (error) {
    const { code: failure, triesLeft, retryAfterSeconds } = toCodeError(error);
    return fail(failure, triesLeft, retryAfterSeconds);
  }
};

export async function submitCodeAction(
  code: string,
  idempotencyKey: string,
): Promise<ActionResult<CodeSubmitResult, CodeErrorCode>> {
  const key = IDEMPOTENCY_KEY.test(idempotencyKey) ? idempotencyKey : crypto.randomUUID();
  return toResult(() => redeemCode(code, key));
}

/** Polled while a code is "still confirming"; a key the backend never saw (404) can't be resumed. */
export async function checkCodeAction(idempotencyKey: string): Promise<ActionResult<CodeSubmitResult, CodeErrorCode>> {
  if (!IDEMPOTENCY_KEY.test(idempotencyKey)) return fail("SERVICE_ERROR");
  return toResult(() => getCodeStatus(idempotencyKey));
}

/** Where today's tries stand, from the backend, so the lock holds on every device and across midnight. */
export async function getCodeAllowanceAction(): Promise<ActionResult<CodeAllowance, CodeErrorCode>> {
  try {
    return { ok: true, data: await getCodeAllowance() };
  } catch (error) {
    return fail(toCodeError(error).code);
  }
}
