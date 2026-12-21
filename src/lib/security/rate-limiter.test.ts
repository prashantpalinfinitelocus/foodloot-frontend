import { describe, expect, it } from "vitest";

import { RateLimiter } from "./rate-limiter";

describe("RateLimiter", () => {
  it("counts reads and writes apart, per visitor", () => {
    const limiter = new RateLimiter({ reads: 3, writes: 2 });
    const t = 1_000;
    expect([1, 2, 3].map(() => limiter.take("1.1.1.1", "GET", t))).toEqual([0, 0, 0]);
    expect(limiter.take("1.1.1.1", "GET", t)).toBeGreaterThan(0);
    expect([1, 2].map(() => limiter.take("1.1.1.1", "POST", t))).toEqual([0, 0]);
    expect(limiter.take("1.1.1.1", "POST", t)).toBeGreaterThan(0);
    expect(limiter.take("2.2.2.2", "GET", t)).toBe(0); // another visitor is unaffected
  });

  it("starts a fresh window after a minute and reports how long to wait", () => {
    const limiter = new RateLimiter({ reads: 1, writes: 1 });
    expect(limiter.take("1.1.1.1", "GET", 0)).toBe(0);
    expect(limiter.take("1.1.1.1", "GET", 10_000)).toBe(50);
    expect(limiter.take("1.1.1.1", "GET", 61_000)).toBe(0);
  });

  it("is off when a limit is zero", () => {
    const limiter = new RateLimiter({ reads: 0, writes: 0 });
    for (let i = 0; i < 500; i++) expect(limiter.take("1.1.1.1", "GET", 0)).toBe(0);
  });
});
