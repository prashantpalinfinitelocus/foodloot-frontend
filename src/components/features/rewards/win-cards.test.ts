import { describe, expect, it } from "vitest";

import type { LootClaim, Win } from "@/types/rewards";

import { winCardCount, winCards } from "./win-cards";

const win = (id: string) => ({ id }) as Win;
const loot = { partnerId: "dominos", total: 9999, validTill: "", rewards: [win("l1"), win("l2"), win("l3")] } as LootClaim;

describe("winCards", () => {
  it("puts the Loot's coupons on one card, where the first of them is", () => {
    const cards = winCards([win("a"), win("l1"), win("l2"), win("b"), win("l3")], loot);
    expect(cards.map((card) => (card.kind === "win" ? card.win.id : "loot"))).toEqual(["a", "loot", "b"]);
  });

  it("leaves every win on its own card when there is no Loot claim to open", () => {
    expect(winCards([win("l1"), win("l2")], null)).toHaveLength(2);
  });
});

describe("winCardCount", () => {
  it("counts the Loot once", () => {
    expect(winCardCount(15, loot)).toBe(13);
    expect(winCardCount(15, null)).toBe(15);
  });
});
