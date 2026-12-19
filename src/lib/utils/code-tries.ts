/**
 * Rejected code tries left, remembered per user in this browser.
 *
 * The backend reports `tries_left` in every redeem answer and at GET /codes/allowance. The last answer is kept here
 * so the Enter code screen opens already locked (or warns about the last try) instead of waiting for another wrong
 * code. Tries reset at midnight IST, but the lock after the 5th rejected attempt lasts 24 hours from that attempt,
 * so it is stored as a point in time and outlives the day. The backend stays the authority: the screen refreshes
 * this from the allowance endpoint when it opens, which also covers another browser or device.
 */
const key = (mobile: string) => `fl:code-tries:${mobile}`;

/** Today's date in India (the day the backend resets tries on), as YYYY-MM-DD. */
export function istDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

const listeners = new Set<() => void>();

/** For `useSyncExternalStore`: told when a count is remembered in this tab. */
export function subscribeTries(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

interface Saved {
  day?: unknown;
  triesLeft?: unknown;
  blockedUntil?: unknown;
}

function read(mobile: string): Saved | null {
  try {
    const raw = window.localStorage.getItem(key(mobile));
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

/** Remembers the count; `retryAfterSeconds` is set when entry is blocked, and the block is kept until it ends. */
export function rememberTriesLeft(mobile: string, triesLeft: number, retryAfterSeconds?: number): void {
  try {
    const blockedUntil = retryAfterSeconds && retryAfterSeconds > 0 ? Date.now() + retryAfterSeconds * 1000 : undefined;
    window.localStorage.setItem(key(mobile), JSON.stringify({ day: istDay(), triesLeft, ...(blockedUntil ? { blockedUntil } : {}) }));
  } catch {
    // Storage blocked: the screen then learns of the lock from the next answer, as before.
  }
  listeners.forEach((listener) => listener());
}

/** When a 24 hour block ends (ms since epoch), or null when not blocked. */
export function recalledBlockedUntil(mobile: string, now: number = Date.now()): number | null {
  const until = read(mobile)?.blockedUntil;
  return typeof until === "number" && until > now ? until : null;
}

/** Tries left as last reported: 0 while blocked, else today's count, or null when unknown or from an earlier day. */
export function recalledTriesLeft(mobile: string): number | null {
  if (recalledBlockedUntil(mobile) !== null) return 0;
  const saved = read(mobile);
  return saved && saved.day === istDay() && typeof saved.triesLeft === "number" ? saved.triesLeft : null;
}

/** "24 hours", "3 hours", "40 minutes": how long until entry reopens, rounded up. */
export function formatWait(seconds: number): string {
  if (seconds >= 3600) {
    const hours = Math.ceil(seconds / 3600);
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}
