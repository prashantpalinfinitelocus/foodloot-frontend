import { describe, expect, it } from "vitest";

import { decodeTierView, encodeTierView, hasFilters, isTier, offersLabel } from "./catalogue-filters";

describe("catalogue filters", () => {
  it("round-trips a tier page id with its filters", () => {
    const filters = { search: "dom", partnerId: "p-1", eligible: true, sort: "points_desc" as const };
    const id = encodeTierView("feast", filters);
    expect(id).toBe("feast?q=dom&partner=p-1&eligible=1&sort=points_desc");
    expect(decodeTierView(id)).toEqual({ tier: "feast", filters });
  });

  it("keeps a bare tier id when there are no filters", () => {
    expect(encodeTierView("bite", {})).toBe("bite");
    expect(decodeTierView("bite")).toEqual({
      tier: "bite",
      filters: { search: undefined, partnerId: undefined, eligible: undefined, sort: undefined },
    });
  });

  it("rejects unknown tiers and drops unknown sorts", () => {
    expect(decodeTierView(undefined)).toBeNull();
    expect(decodeTierView("snack")).toBeNull();
    expect(decodeTierView("loot?sort=random")?.filters.sort).toBeUndefined();
    expect(isTier("loot")).toBe(true);
    expect(isTier(null)).toBe(false);
  });

  it("reports active filters and pluralises counts", () => {
    expect(hasFilters({})).toBe(false);
    expect(hasFilters({ eligible: true })).toBe(true);
    expect(offersLabel(1)).toBe("1 offer");
    expect(offersLabel(7)).toBe("7 offers");
  });
});
