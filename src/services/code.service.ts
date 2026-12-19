import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import { backendApi } from "@/lib/api/server-api";
import type { CodeAllowance, CodeAllowanceDto, CodeErrorCode, CodeSubmitResult, RedeemResponseDto } from "@/types/code";

export class CodeRejectedError extends Error {
  constructor(
    public readonly code: CodeErrorCode,
    public readonly triesLeft?: number,
    public readonly retryAfterSeconds?: number,
  ) {
    super(`Code rejected: ${code}`);
    this.name = "CodeRejectedError";
  }
}

const REJECTIONS: Record<Exclude<RedeemResponseDto["result"], "valid">, CodeErrorCode> = {
  invalid: "INVALID",
  used: "ALREADY_USED",
  ineligible: "INELIGIBLE",
  limit: "DAILY_LIMIT",
  locked: "LOCKED",
  confirming: "PENDING",
};

function toOutcome(response: RedeemResponseDto): CodeSubmitResult {
  if (response.result !== "valid") {
    throw new CodeRejectedError(
      REJECTIONS[response.result] ?? "SERVICE_ERROR",
      response.tries_left,
      response.retry_after_seconds,
    );
  }

  return {
    pointsAdded: response.coins_earned ?? 0,
    newBalance: response.balance ?? 0,
    lootUnlocked: Boolean(response.loot_unlocked),
  };
}

/** Sends a code. Always with an Idempotency-Key: a slow Mix Code check ("confirming") is finished under that key. */
export async function redeemCode(code: string, idempotencyKey: string): Promise<CodeSubmitResult> {
  return toOutcome(
    await backendApi.post<RedeemResponseDto>(
      API_ENDPOINTS.code.redeem,
      { code },
      { headers: { "Idempotency-Key": idempotencyKey } },
    ),
  );
}

/** Asks how a still-confirming code ended up; same outcomes as `redeemCode`, `PENDING` while it is unresolved. */
export async function getCodeStatus(idempotencyKey: string): Promise<CodeSubmitResult> {
  return toOutcome(await backendApi.get<RedeemResponseDto>(API_ENDPOINTS.code.redeemStatus(idempotencyKey)));
}

/** Today's tries left and, when the 5 are used up, how long until code entry reopens. */
export async function getCodeAllowance(): Promise<CodeAllowance> {
  const dto = await backendApi.get<CodeAllowanceDto>(API_ENDPOINTS.code.allowance);
  return { validUsed: dto.valid_used, triesLeft: dto.tries_left, ...(dto.retry_after_seconds ? { retryAfterSeconds: dto.retry_after_seconds } : {}) };
}
