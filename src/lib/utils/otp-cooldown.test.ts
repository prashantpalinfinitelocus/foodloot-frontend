import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { otpCooldownLeft, startOtpCooldown } from "./otp-cooldown";

describe("OTP cooldown", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("counts down per number and ends", () => {
    expect(otpCooldownLeft("9999222200")).toBe(0);
    startOtpCooldown("9999222200", 30);
    expect(otpCooldownLeft("9999222200")).toBe(30);
    expect(otpCooldownLeft("9999222201")).toBe(0);
    vi.advanceTimersByTime(12_000);
    expect(otpCooldownLeft("9999222200")).toBe(18);
    vi.advanceTimersByTime(20_000);
    expect(otpCooldownLeft("9999222200")).toBe(0);
  });
});
