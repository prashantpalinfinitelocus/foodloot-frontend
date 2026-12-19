import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { formatWait, istDay, recalledBlockedUntil, recalledTriesLeft, rememberTriesLeft } from "./code-tries";

describe("code tries memory", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it("recalls the last count for the same user today", () => {
    expect(recalledTriesLeft("9999222200")).toBeNull();
    rememberTriesLeft("9999222200", 1);
    expect(recalledTriesLeft("9999222200")).toBe(1);
    expect(recalledTriesLeft("9999222201")).toBeNull();
  });

  it("forgets it after midnight IST", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T18:00:00Z")); // 23:30 IST
    rememberTriesLeft("9999222200", 0);
    expect(recalledTriesLeft("9999222200")).toBe(0);
    vi.setSystemTime(new Date("2026-12-10T18:45:00Z")); // 00:15 IST next day
    expect(recalledTriesLeft("9999222200")).toBeNull();
  });

  it("names the day in India", () => {
    expect(istDay(new Date("2026-12-10T19:00:00Z"))).toBe("2026-12-11");
  });

  it("keeps a 24 hour block across midnight and lets it end on time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T18:00:00Z")); // 23:30 IST
    rememberTriesLeft("9999222200", 0, 86_400);
    vi.setSystemTime(new Date("2026-12-11T06:00:00Z")); // next day, 11:30 IST
    expect(recalledTriesLeft("9999222200")).toBe(0);
    expect(recalledBlockedUntil("9999222200")).not.toBeNull();
    vi.setSystemTime(new Date("2026-12-11T18:00:01Z")); // 24 hours and a second after the 5th try
    expect(recalledBlockedUntil("9999222200")).toBeNull();
    expect(recalledTriesLeft("9999222200")).toBeNull();
  });

  it("words the wait", () => {
    expect(formatWait(86_400)).toBe("24 hours");
    expect(formatWait(3_601)).toBe("2 hours");
    expect(formatWait(3_600)).toBe("1 hour");
    expect(formatWait(1_800)).toBe("30 minutes");
    expect(formatWait(5)).toBe("1 minute");
  });
});
