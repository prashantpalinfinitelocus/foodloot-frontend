import { describe, expect, it } from "vitest";

import type { RewardRow } from "@/types/admin";

import { filterRewards, limitLabel, paginate, parseRewardListQuery, summaryLabel, tierCounts } from "./reward-list";

const row = (over: Partial<RewardRow>): RewardRow => ({
  id: "1", partnerId: "p1", name: "n", tier: "bite", offerText: "₹50 off", subtitle: "", minimumOrder: "", faceValueInr: 50, couponsPerClaim: 1, pointsCost: 300,
  terms: "", imageUrl: "", detailsComplete: true, regions: ["all"], startsAt: "", endsAt: "", status: "active", lowStockLevel: 5, sortOrder: 0, updatedAt: "", partnerName: "Domino's", stock: 5, stockLow: false,
  displayStatus: "live", ...over,
});

describe("reward list helpers", () => {
  it("parses tab, region, search and page from the URL and ignores junk", () => {
    expect(parseRewardListQuery({ tier: "feast", region: "south_west", q: " momo ", page: "2" })).toMatchObject({ tier: "feast", region: "south_west", q: "momo", page: 2 });
    expect(parseRewardListQuery({ tier: "gold", region: "mars", page: "-4" })).toMatchObject({ tier: undefined, region: undefined, page: 1 });
  });

  it("keeps all-India rewards when a region is chosen and filters by partner and search", () => {
    const rows = [row({ id: "a", regions: ["south_west"] }), row({ id: "b", regions: ["north_east"] }), row({ id: "c", regions: ["all"] }), row({ id: "d", partnerId: "p2", partnerName: "Wow! Momo" })];
    expect(filterRewards(rows, { region: "south_west" }).map((r) => r.id)).toEqual(["a", "c", "d"]);
    expect(filterRewards(rows, { partnerId: "p2" }).map((r) => r.id)).toEqual(["d"]);
    expect(filterRewards(rows, { q: "momo" }).map((r) => r.id)).toEqual(["d"]);
  });

  it("counts tiers, paginates and writes the limit and summary labels", () => {
    const rows = [row({ tier: "treat" }), row({ tier: "bite", displayStatus: "sold_out" }), row({ tier: "loot", displayStatus: "paused" })];
    expect(tierCounts(rows)).toEqual({ all: 3, treat: 1, bite: 1, feast: 0, loot: 1 });
    expect(paginate([1, 2, 3, 4, 5], 2, 2)).toEqual({ items: [3, 4], page: 2, pages: 3 });
    expect(paginate([1], 9, 8).page).toBe(1);
    expect(limitLabel({ tier: "bite", dailyLimit: 1, monthlyLimit: 5 })).toBe("1 a day, 5 a month");
    expect(limitLabel({ tier: "loot" })).toBe("1 per user");
    expect(summaryLabel(rows)).toBe("3 rewards · 1 sold out · 1 paused");
  });
});
