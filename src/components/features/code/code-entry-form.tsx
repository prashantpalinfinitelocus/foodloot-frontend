"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";

import { checkCodeAction, getCodeAllowanceAction, submitCodeAction } from "@/actions/code.actions";
import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { Button } from "@/components/ui/button";
import { CODE_RESULTS } from "@/constants/analytics";
import { CAMPAIGN } from "@/constants/campaign";
import { useSessionExpired } from "@/hooks/use-session-expired";
import { trackEvent } from "@/lib/analytics/gtag";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";
import { recalledBlockedUntil, recalledTriesLeft, rememberTriesLeft, subscribeTries } from "@/lib/utils/code-tries";
import { sanitizeCode } from "@/lib/utils/validation";
import { requestTiltPermission } from "@/lib/utils/tilt";
import { createIdempotencyKey } from "@/lib/utils/idempotency";
import type { CodeResult } from "@/types/analytics";
import type { CodeErrorCode, CodeSubmitResult } from "@/types/code";

import { CodeMessage } from "./code-message";
import { DAILY_LIMIT_NOTICE } from "./daily-limit-sheet";
import { PointsPopped } from "./points-popped";
import { useIosTapCaret } from "./use-ios-tap-caret";

type Status =
  | { kind: "idle" }
  | { kind: "error"; code: CodeErrorCode; message: string; triesLeft?: number; retryAfterSeconds?: number }
  /** E6: Mix Code has not answered yet; `slow` once the bounded poll gave up waiting. */
  | { kind: "confirming"; key: string; slow: boolean }
  | ({ kind: "success" } & CodeSubmitResult);

/** How a code that is "still confirming" is followed up: ask every 2s, for up to a minute. */
export const CONFIRM_POLL = { intervalMs: 2000, maxMs: 60_000 } as const;

/** Errors that lock the form until the user leaves (E3, E4, E6). */
const BLOCKING: ReadonlySet<CodeErrorCode> = new Set([
  "DAILY_LIMIT",
  "LOCKED",
  "PENDING",
  "SESSION_EXPIRED",
  "NOT_ALLOWED",
  "CAMPAIGN_ENDED",
]);

/** Errors where the code itself is cleared because it can't be retried today. */
const CLEARS_CODE: ReadonlySet<CodeErrorCode> = new Set(["DAILY_LIMIT", "LOCKED", "NOT_ALLOWED", "CAMPAIGN_ENDED"]);

const RETRYABLE: ReadonlySet<CodeErrorCode> = new Set(["SERVICE_ERROR"]);

/** Refusals that buzz: invalid, used, ineligible, locked, daily limit, service error. Not "still confirming". */
const SILENT: ReadonlySet<CodeErrorCode> = new Set(["PENDING", "SESSION_EXPIRED"]);

const ERROR_COPY: Partial<Record<CodeErrorCode, string>> = CAMPAIGN.codeEntry.errors;

/** Rejections that use up one of the day's 5 tries: wrong, already used, or not part of Food Loot. */
const COUNTS_AS_TRY: ReadonlySet<CodeErrorCode> = new Set(["INVALID", "ALREADY_USED", "INELIGIBLE"]);

const DAY_SECONDS = 24 * 60 * 60;

/** E1 a rejected code with tries left, E1b the 5th try, E3 locked for 24 hours; everything else uses its code's copy. */
export function errorMessage(error: { code: CodeErrorCode; message: string; triesLeft?: number; retryAfterSeconds?: number }): string {
  const { invalid, noTriesLeft, locked, perDay } = CAMPAIGN.codeEntry.tries;
  if (COUNTS_AS_TRY.has(error.code) && error.triesLeft !== undefined) {
    const base = error.code === "INVALID" ? invalid : (ERROR_COPY[error.code] ?? error.message);
    if (error.triesLeft <= 0) return noTriesLeft;
    return `${base} ${error.triesLeft} of ${perDay} tries left today.`;
  }
  if (error.code === "LOCKED") return locked;
  return ERROR_COPY[error.code] ?? error.message;
}

/** Seconds left of a remembered 24 hour block; the full block when only the lock itself is remembered. */
function remainingBlockSeconds(mobile: string): number {
  const until = recalledBlockedUntil(mobile);
  return until === null ? DAY_SECONDS : Math.max(1, Math.round((until - Date.now()) / 1000));
}

type Settled = Awaited<ReturnType<typeof submitCodeAction>>;

/**
 * Runs a code action; a response the server action can't deliver (a firewall's 403 page, a dropped connection)
 * becomes an inline error under the field instead of an error that takes the whole page down.
 */
async function guarded(run: () => Promise<Settled>): Promise<Settled> {
  try {
    return await run();
  } catch {
    return { ok: false, error: { code: "SERVICE_ERROR", message: CAMPAIGN.codeEntry.unexpected } };
  }
}

export interface CodeEntryFormProps {
  headingId: string;
  /** Show the sample code as the placeholder, to guide first-time users. */
  guide?: boolean;
}

export function CodeEntryForm({ headingId, guide = false }: CodeEntryFormProps) {
  const copy = CAMPAIGN.codeEntry;
  const { addPoints, user, balance } = useAppData();
  const mobile = user.mobile;
  const { open } = useAppView();
  const onSessionExpired = useSessionExpired();
  const inputRef = useRef<HTMLInputElement>(null);
  useIosTapCaret(inputRef);
  const attempt = useRef<{ code: string; key: string } | null>(null);
  const messageId = useId();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [checking, startCheck] = useTransition();
  /** Wrong tries left today as last reported by the backend (remembered in this browser), before anything is typed. */
  const knownTries = useSyncExternalStore(
    subscribeTries,
    () => recalledTriesLeft(mobile),
    () => null,
  );

  // Opening the screen with today's tries already used up shows the lock at once, rather than after another try.
  const lockedEarlier = status.kind === "idle" && knownTries !== null && knownTries <= 0;
  const error: Extract<Status, { kind: "error" }> | null =
    status.kind === "error"
      ? status
      : lockedEarlier
        ? {
            kind: "error",
            code: "LOCKED",
            message: CAMPAIGN.codeEntry.tries.locked,
            triesLeft: 0,
            retryAfterSeconds: remainingBlockSeconds(mobile),
          }
        : null;
  const confirming = status.kind === "confirming" ? status : null;
  const blocked = confirming !== null || (error !== null && BLOCKING.has(error.code));
  // E1b: the 5th wrong try leaves the code in the field but SUBMIT off until the user edits it.
  const noTriesLeft = error !== null && COUNTS_AS_TRY.has(error.code) && error.triesLeft !== undefined && error.triesLeft <= 0;
  const canSubmit = code.trim().length > 0 && !checking && !blocked && !noTriesLeft;
  const muted = checking || blocked;

  /** Today's codes as the backend last counted them; unknown until it has answered. */
  const usage = useRef<{ valid: number; triesLeft: number } | null>(null);
  /** The submitted code's check is still unresolved ("Still confirming"), so its one result event is still to send. */
  const unresolved = useRef(false);

  /** One event per submit, with how it ended: a code that is confirmed later counts as what it turned out to be. */
  const trackResult = useCallback((result: CodeResult, triesLeft?: number) => {
    unresolved.current = false;
    if (usage.current) {
      if (result === "valid") usage.current.valid += 1;
      if (triesLeft !== undefined) usage.current.triesLeft = triesLeft;
    }
    trackEvent("code_validation_result", {
      result,
      tries_left: triesLeft ?? usage.current?.triesLeft,
      valid_codes_today: usage.current?.valid,
    });
  }, []);

  // Leaving while the code is still being confirmed: that is all this visit learns about it.
  useEffect(
    () => () => {
      if (unresolved.current) trackResult("confirming");
    },
    [trackResult],
  );

  /** Applies the outcome of a submit or a poll; returns true while the code is still unresolved. */
  const settle = useCallback(
    (result: Settled, key: string): boolean => {
      if (result.ok) {
        attempt.current = null;
        haptic("success");
        trackResult("valid");
        addPoints(result.data.pointsAdded, result.data.newBalance);
        setStatus({ kind: "success", ...result.data });
        setCode("");
        return false;
      }
      if (result.error.code === "PENDING") {
        unresolved.current = true;
        setStatus((current) => (current.kind === "confirming" ? current : { kind: "confirming", key, slow: false }));
        return true;
      }
      trackResult(CODE_RESULTS[result.error.code], result.error.code === "LOCKED" ? 0 : result.error.triesLeft);
      if (onSessionExpired(result.error.code)) return false;
      if (!SILENT.has(result.error.code)) haptic("error");
      if (!RETRYABLE.has(result.error.code)) attempt.current = null;
      if (CLEARS_CODE.has(result.error.code)) setCode("");
      // Figma E4: the limit sheet rises over Home, not over the form.
      if (result.error.code === "DAILY_LIMIT") open("home", DAILY_LIMIT_NOTICE);
      if (result.error.code === "LOCKED" || COUNTS_AS_TRY.has(result.error.code)) {
        const left = result.error.code === "LOCKED" ? 0 : result.error.triesLeft;
        if (left !== undefined) {
          rememberTriesLeft(mobile, left, result.error.retryAfterSeconds);
        }
      }
      setStatus({ kind: "error", ...result.error });
      return false;
    },
    [addPoints, mobile, onSessionExpired, open, trackResult],
  );

  // The backend is the authority on today's tries and on a 24 hour block: refresh what this browser remembers, so a lock
  // set on another device shows here and one that has ended no longer does.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const result = await getCodeAllowanceAction();
        if (cancelled || !result.ok) return;
        usage.current = { valid: result.data.validUsed, triesLeft: result.data.triesLeft };
        rememberTriesLeft(mobile, result.data.triesLeft, result.data.retryAfterSeconds);
      } catch {
        // Offline or blocked: what is remembered stays, and the next answer corrects it.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mobile]);

  // E6: follow a still-confirming code under its own Idempotency-Key until it resolves or the wait runs out.
  const confirmingKey = confirming && !confirming.slow ? confirming.key : null;
  useEffect(() => {
    if (!confirmingKey) return;
    let cancelled = false;
    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const result = await guarded(() => checkCodeAction(confirmingKey));
      if (cancelled) return;
      if (!settle(result, confirmingKey)) return;
      if (Date.now() - startedAt >= CONFIRM_POLL.maxMs) {
        trackResult("confirming");
        setStatus({ kind: "confirming", key: confirmingKey, slow: true });
        return;
      }
      timer = setTimeout(() => void poll(), CONFIRM_POLL.intervalMs);
    };
    timer = setTimeout(() => void poll(), CONFIRM_POLL.intervalMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [confirmingKey, settle, trackResult]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    // iOS only allows the tilt prompt from a tap: ask now, so the celebration's food can follow the phone.
    requestTiltPermission();

    if (attempt.current?.code !== code) attempt.current = { code, key: createIdempotencyKey() };
    const { key } = attempt.current;
    // Every code checked today, this one included: the valid ones and the ones that cost a try.
    const submitted = usage.current
      ? usage.current.valid + (CAMPAIGN.codeEntry.tries.perDay - usage.current.triesLeft) + 1
      : undefined;
    trackEvent("code_submit", { codes_submitted_today: submitted, points_balance: balance });

    startCheck(async () => {
      settle(await guarded(() => submitCodeAction(code, key)), key);
    });
  };

  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit}
        aria-labelledby={headingId}
        className="flex flex-col gap-4 md:gap-5"
      >
        <div className="flex flex-col gap-3 md:gap-[15px]">
          <div
            className={cn(
              "flex h-16 items-center rounded-2xl border-2 px-4 transition-colors md:h-20 md:rounded-[20px] md:border-[2.5px]",
              muted
                ? "border-transparent bg-[#f4f4f4]"
                : error
                  ? "border-brand bg-white"
                  : "border-ink bg-white",
            )}
          >
            <input
              ref={inputRef}
              aria-label="Unique code"
              placeholder={guide ? CAMPAIGN.uniqueCode.sample.replace(/\s/g, "") : copy.placeholder}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="go"
              autoFocus={guide}
              value={code}
              readOnly={checking}
              disabled={blocked}
              aria-invalid={(error !== null && !blocked) || undefined}
              aria-describedby={error || confirming || knownTries === 1 ? messageId : undefined}
              onChange={(event) => {
                const field = event.target;
                const typed = field.value;
                const clean = sanitizeCode(typed);
                const at = field.selectionStart;
                setCode(clean);
                // Cleaning the code (a small letter, a space) makes the browser put the cursor at the end: keep it after
                // what was just typed, once React has written the clean code back.
                if (clean !== typed && at !== null) {
                  const caret = sanitizeCode(typed.slice(0, at)).length;
                  queueMicrotask(() => field.setSelectionRange(caret, caret));
                }
                if (error && !blocked) setStatus({ kind: "idle" });
              }}
              className={cn(
                "h-full w-full min-w-0 bg-transparent text-center text-2xl leading-[1.2] font-semibold text-ink uppercase caret-brand outline-none disabled:text-ink md:text-[1.75rem]",
                "read-only:caret-transparent disabled:cursor-not-allowed disabled:caret-transparent",
                "placeholder:text-[#a3a3a3]",
                guide
                  ? "placeholder:font-semibold"
                  : "placeholder:text-base placeholder:font-normal placeholder:normal-case",
              )}
            />
          </div>

          {error && (
            <CodeMessage id={messageId} tone="error">
              {errorMessage(error)}
            </CodeMessage>
          )}
          {!error && !confirming && knownTries === 1 && (
            <CodeMessage id={messageId} tone="warning">
              {copy.tries.lastTry}
            </CodeMessage>
          )}
          {confirming && (
            <CodeMessage id={messageId} tone="pending">
              {confirming.slow ? copy.confirmingSlow : copy.confirming}
            </CodeMessage>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          disabled={!canSubmit && !checking}
          loading={checking}
          loadingText={copy.checking}
          className="rounded-2xl text-base tracking-[0.06em] shadow-[0_5px_0_0_#6e0005] disabled:shadow-none"
        >
          {copy.submit}
        </Button>
      </form>

      {status.kind === "success" && (
        <PointsPopped
          result={status}
          // Figma: Back slides Home back in from the left; after the count-up Home dissolves in (350ms).
          onBack={() => open("home")}
          onDone={() => open("home")}
        />
      )}
    </>
  );
}
