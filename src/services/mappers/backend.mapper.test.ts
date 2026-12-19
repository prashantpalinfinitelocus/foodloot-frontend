import { describe, expect, it } from "vitest";

import type { ClaimDto, EntryDto, RewardDto, WinDto } from "@/types/backend";

import { lootClaimFromWins, partnerIdFromSlug, toReward, toTransaction, toWin, winsFromClaim } from "./backend.mapper";

const partner = { id: "p1", slug: "wow-momo", name: "Wow! Momo", logo_url: "", brand_color: "#000" };

function reward(overrides: Partial<RewardDto> = {}): RewardDto {
  return {
    id: "r1",
    partner,
    name: "Flat ₹100 off",
    tier: "bite",
    offer_text: "Flat ₹100 off",
    subtitle: "Steamed momo platter",
    minimum_order: "₹299 before taxes",
    valid_till: "2027-05-13T18:29:00Z",
    face_value_inr: 100,
    coupons_per_claim: 1,
    coin_cost: 600,
    terms: "",
    eligible: true,
    sold_out: false,
    low_stock: false,
    ...overrides,
  };
}

describe("partnerIdFromSlug", () => {
  it("maps backend slugs to frontend keys", () => {
    expect(partnerIdFromSlug("wow-momo")).toBe("wowMomo");
    expect(partnerIdFromSlug("dominos")).toBe("dominos");
    expect(partnerIdFromSlug("unknown")).toBeNull();
  });
});

describe("toReward", () => {
  it("maps fields and the stock state", () => {
    expect(toReward(reward())).toMatchObject({
      id: "r1",
      partnerId: "wowMomo",
      title: "Flat ₹100 off",
      value: 100,
      points: 600,
      stock: "available",
    });
    expect(toReward(reward({ low_stock: true }))?.stock).toBe("few");
    expect(toReward(reward({ sold_out: true, low_stock: true }))?.stock).toBe("soldOut");
  });

  it("values a Loot at face value times coupons and dates it in IST", () => {
    const loot = toReward(reward({ tier: "loot", face_value_inr: 3333, coupons_per_claim: 3 }));
    expect(loot?.value).toBe(9999);
    expect(loot?.validTill).toBe("2027-05-13");
  });

  it("skips partners the frontend has no branding for", () => {
    expect(toReward(reward({ partner: { ...partner, slug: "kfc" } }))).toBeNull();
  });
});

describe("toWin and winsFromClaim", () => {
  const win: WinDto = {
    coupon_id: "c1",
    code: "DOQ7-4K8P",
    claim_id: "cl1",
    reference: "FL-RD-3F9A21C4",
    reward_id: "r1",
    partner_id: "p1",
    partner_slug: "dominos",
    partner_name: "Domino's",
    reward_name: "Flat ₹150 off",
    offer_text: "Flat ₹150 off",
    subtitle: "Any medium pizza",
    terms: "",
    tier: "bite",
    face_value_inr: 150,
    points_paid: 900,
    issued_at: "2026-11-13T10:00:00Z",
    expires_at: "2027-05-13T10:00:00Z",
  };

  it("maps a win with its reference and dates", () => {
    expect(toWin(win)).toEqual({
      id: "c1",
      rewardId: "r1",
      partnerId: "dominos",
      tier: "bite",
      title: "Flat ₹150 off",
      subtitle: "Any medium pizza",
      code: "DOQ7-4K8P",
      ref: "FL-RD-3F9A21C4",
      pointsPaid: 900,
      validFrom: "2026-11-13",
      validTill: "2027-05-13",
    });
  });

  it("returns one win per coupon of a claim", () => {
    const claim: ClaimDto = {
      claim_id: "cl1",
      reference: "FL-LT-AAAA1111",
      reward: reward({ tier: "loot", partner: { ...partner, slug: "dominos" }, coupons_per_claim: 3, face_value_inr: 3333 }),
      coupons: [
        { id: "a", code: "AAAA", expires_at: "2027-06-01T00:00:00Z" },
        { id: "b", code: "BBBB", expires_at: "2027-06-01T00:00:00Z" },
        { id: "c", code: "CCCC", expires_at: "2027-06-01T00:00:00Z" },
      ],
      balance: 1400,
      replayed: false,
    };
    const wins = winsFromClaim(claim, new Date("2027-01-10T08:00:00Z"));
    expect(wins.map((item) => item.code)).toEqual(["AAAA", "BBBB", "CCCC"]);
    expect(wins[0]).toMatchObject({ ref: "FL-LT-AAAA1111", validFrom: "2027-01-10", partnerId: "dominos", title: "₹3,333 off" });
    expect(lootClaimFromWins(wins, 9999)).toMatchObject({ partnerId: "dominos", total: 9999, validTill: "2027-06-01" });
  });

  it("has no Loot claim without a Loot win", () => {
    expect(lootClaimFromWins([toWin(win)!], 9999)).toBeNull();
  });
});

describe("toTransaction", () => {
  const entry: EntryDto = {
    id: "e1",
    kind: "debit",
    amount: 900,
    reason: "reward_claim",
    title: "Domino's · Flat ₹150 off",
    reference: "FL-RD-3F9A21C4",
    balance_after: 100,
    created_at: "2026-11-27T13:03:00+05:30",
  };

  it("signs the points by direction", () => {
    expect(toTransaction(entry)).toMatchObject({ kind: "spent", points: -900, detail: "Ref FL-RD-3F9A21C4" });
    expect(toTransaction({ ...entry, kind: "credit" })).toMatchObject({ kind: "earned", points: 900 });
  });
});
