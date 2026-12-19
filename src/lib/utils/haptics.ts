/**
 * Haptic feedback for the moments that matter. Figma doesn't specify haptics, so the patterns follow the
 * platform conventions (Android's "tick", "confirm" and "reject" feel). Browsers vibrate only on Android
 * (Chrome, Samsung Internet, Firefox); desktop and iOS Safari have no Vibration API, so this does nothing there.
 * Skipped when the user prefers reduced motion.
 */
export const HAPTICS = {
  /** A light tick: a tab, a toggle, a copy. */
  tap: 10,
  /** A step that took effort landed: code accepted, reward claimed, hold-to-claim complete. */
  success: [18, 60, 28],
  /** Something was refused: wrong OTP, invalid or used code. */
  error: [36, 50, 36],
  /** A big moment: Points popped, Loot unlocked. */
  celebrate: [24, 40, 24, 40, 60],
} as const satisfies Record<string, number | readonly number[]>;

export type HapticKind = keyof typeof HAPTICS;

export function haptic(kind: HapticKind): boolean {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  const pattern = HAPTICS[kind];
  try {
    return navigator.vibrate(typeof pattern === "number" ? pattern : [...pattern]);
  } catch {
    return false;
  }
}
