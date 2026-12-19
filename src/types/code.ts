export type CodeErrorCode =
  | "INVALID"
  | "ALREADY_USED"
  | "INELIGIBLE"
  | "DAILY_LIMIT"
  | "SERVICE_ERROR"
  | "LOCKED"
  | "PENDING"
  | "SESSION_EXPIRED"
  | "NOT_ALLOWED"
  | "CAMPAIGN_ENDED";

export interface CodeSubmitResult {
  pointsAdded: number;
  newBalance: number;
  lootUnlocked: boolean;
}

export interface RedeemResponseDto {
  result: "valid" | "invalid" | "used" | "ineligible" | "limit" | "locked" | "confirming";
  coins_earned?: number;
  balance?: number;
  loot_unlocked?: boolean;
  replayed?: boolean;
  /** Rejected attempts left today; sent with `invalid`, `used`, `ineligible` and `locked`. */
  tries_left?: number;
  /** Seconds until code entry reopens; sent with `locked` and with the 5th rejected attempt (24 hour block). */
  retry_after_seconds?: number;
}

/** GET /codes/allowance: what the user may still do today. */
export interface CodeAllowanceDto {
  valid_used: number;
  valid_limit: number;
  tries_left: number;
  retry_after_seconds?: number;
}

export interface CodeAllowance {
  /** Valid codes entered today. */
  validUsed: number;
  triesLeft: number;
  /** Seconds until code entry reopens; absent while entry is open. */
  retryAfterSeconds?: number;
}
