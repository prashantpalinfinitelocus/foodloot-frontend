import { describe, expect, it } from "vitest";

import { centreFirst, lootRewardsLine } from "./loot-copy";

describe("centreFirst", () => {
  it("moves the first item into the middle of three", () => {
    expect(centreFirst(["dominos", "mcdonalds", "wowMomo"])).toEqual(["mcdonalds", "dominos", "wowMomo"]);
  });

  it("leaves short lists alone", () => {
    expect(centreFirst(["a", "b"])).toEqual(["a", "b"]);
  });
});

describe("lootRewardsLine", () => {
  it("describes a multi-coupon Loot", () => {
    expect(lootRewardsLine(3, 3333, 9999)).toBe("3 rewards of ₹3,333");
  });

  it("never states a breakdown that does not add up to the Loot total", () => {
    expect(lootRewardsLine(10, 1000, 9999)).toBe("₹9,999 in rewards");
  });

  it("describes a single-coupon Loot", () => {
    expect(lootRewardsLine(1, 1000, 9999)).toBe("One ₹9,999 reward");
  });
});
