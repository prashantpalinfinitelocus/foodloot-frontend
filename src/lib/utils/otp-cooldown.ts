/**
 * The resend wait after an OTP was sent, per mobile number, kept for the tab's lifetime. It lets "Edit" on the OTP
 * screen and "Get OTP" again return to the same countdown instead of asking the backend (30s gap, 5 per hour) for a
 * new code, and it survives the pop-up closing.
 */
const key = (mobile: string) => `fl:otp-cooldown:${mobile}`;

/** Marks `seconds` of waiting from now. */
export function startOtpCooldown(mobile: string, seconds: number): void {
  try {
    window.sessionStorage.setItem(key(mobile), String(Date.now() + Math.max(0, seconds) * 1000));
  } catch {
    // Storage blocked: the backend's own limit still applies.
  }
}

/** Whole seconds still to wait for this number; 0 once the wait is over. */
export function otpCooldownLeft(mobile: string): number {
  try {
    const endsAt = Number(window.sessionStorage.getItem(key(mobile)));
    return Number.isFinite(endsAt) ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : 0;
  } catch {
    return 0;
  }
}
