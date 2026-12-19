import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "@/types/wallet";

import { currentTier, lifetimePoints, pointsBand, readLedger, trackPointsCredited, trackPointsSpent, type ProgressState } from "./progress";

const gtag = vi.fn();
const events = () => gtag.mock.calls.map(([, name, { campaign_id: _c, device_type: _d, ...params }]) => [name, params]);
const entry = (kind: Transaction["kind"], points: number, minute: number): Transaction => ({
  id: `${kind}-${minute}`, kind, points, title: "", detail: "", at: new Date(Date.UTC(2027, 0, 1, 0, minute)).toISOString(),
});
const state = (balance: number, transactions: Transaction[] = []): ProgressState => ({ balance, transactions, config: null, loot: { threshold: 54600 } });

beforeEach(() => {
  gtag.mockReset();
  window.gtag = gtag;
});
afterEach(() => delete window.gtag);

it("reads the wallet's history in time order, whatever order it comes in", () => {
  expect(readLedger([entry("spent", -30, 2), entry("earned", 20, 1), entry("earned", 10, 0), entry("earned", 5, 3)])).toEqual({
    bottles: 3, spent: 30, peak: 30,
  });
});

it("counts spent Points in the lifetime total", () => {
  expect(lifetimePoints(state(5, [entry("earned", 35, 0), entry("spent", -30, 1)]))).toBe(35);
});

it.each([
  [29, undefined],
  [30, "treat"],
  [100, "bite"],
  [280, "feast"],
  [54600, "loot"],
])("puts %i Points in tier %s", (balance, tier) => {
  expect(currentTier(state(balance))).toBe(tier);
});

it("goes by the backend's tiers when it sends them", () => {
  expect(currentTier({ ...state(50), config: { tierPoints: { treat: 60 }, region: null, dailyCodeLimit: 2 } })).toBeUndefined();
});

it.each([
  [9999, "below_10k"],
  [10000, "10k_to_50k"],
  [50000, "10k_to_50k"],
  [50001, "above_50k"],
])("puts %i Points in band %s", (balance, band) => {
  expect(pointsBand(balance)).toBe(band);
});

describe("a valid code", () => {
  it("reports the Points, the progress and the tier it unlocks", () => {
    trackPointsCredited(state(10, [entry("earned", 10, 0)]), 20, 30);
    expect(events()).toEqual([
      ["points_credited", { points_added: 20, points_balance: 30, code_number: 2 }],
      ["bumper_progress", { bottles_count: 2, points_balance: 30, points_spent: 0, lifetime_points: 30 }],
      ["tier_unlocked", { tier: "treat", points_balance: 30 }],
    ]);
  });

  it("doesn't unlock a tier again that was reached before Points were spent", () => {
    trackPointsCredited(state(10, [entry("earned", 40, 0), entry("spent", -30, 1)]), 30, 40);
    expect(events().map(([name]) => name)).toEqual(["points_credited", "bumper_progress"]);
  });

  it("unlocks the Bumper when nothing was spent", () => {
    trackPointsCredited(state(53560, [entry("earned", 53560, 0)]), 1040, 54600);
    expect(events().slice(2)).toEqual([
      ["tier_unlocked", { tier: "loot", points_balance: 54600 }],
      ["bumper_unlocked", { bottles_count: 2, points_balance: 54600 }],
    ]);
  });

  it("unlocks the Loot, but not the Bumper, after spending", () => {
    trackPointsCredited(state(54000, [entry("earned", 54100, 0), entry("spent", -100, 1)]), 600, 54600);
    expect(events().slice(2).map(([name]) => name)).toEqual(["tier_unlocked"]);
  });
});

it("reports the progress after a claim", () => {
  trackPointsSpent(state(100, [entry("earned", 100, 0)]), 70);
  expect(events()).toEqual([["bumper_progress", { bottles_count: 1, points_balance: 70, points_spent: 30, lifetime_points: 100 }]]);
});
