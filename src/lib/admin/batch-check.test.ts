import { describe, expect, it } from "vitest";

import { groupErrors, monthsFromNow, rowRanges, unknownRewards } from "./batch-check";

describe("rowRanges", () => {
  it("joins consecutive rows", () => {
    expect(rowRanges([114, 112, 113, 200, 112])).toEqual(["112–114", "200"]);
  });
});

describe("groupErrors", () => {
  const errors = [
    { row: 112, code: "A", reason: "duplicate code in this file" },
    { row: 113, code: "B", reason: "duplicate code in this file" },
    { row: 401, code: "C", reason: "missing expiry date" },
    { row: 1204, code: "D", reason: "code must be 8 to 12 characters" },
  ];
  it("groups by cause, biggest first, with row ranges", () => {
    const groups = groupErrors(errors);
    expect(groups.map((g) => [g.title, g.count, g.rows])).toEqual([
      ["Duplicate codes", 2, "Rows 112–113"],
      ["Missing expiry date", 1, "Rows 401"],
      ["Code length", 1, "Rows 1204"],
    ]);
  });
  it("says how many more rows when the list is long", () => {
    const many = [1, 3, 5, 7, 9, 11].map((row) => ({ row, code: "x", reason: "missing expiry date" }));
    expect(groupErrors(many)[0]?.rows).toBe("Rows 1, 3, 5 and 3 more");
  });
  it("keeps an unknown reason as its own group", () => {
    expect(groupErrors([{ row: 2, code: "", reason: "set is incomplete" }])[0]).toMatchObject({ title: "Set is incomplete", check: "Rejected" });
  });
});

describe("monthsFromNow", () => {
  it("counts whole calendar months", () => {
    expect(monthsFromNow("2028-01-14T00:00:00Z", new Date("2027-07-14T00:00:00Z"))).toBe("6 months from today");
    expect(monthsFromNow("2027-07-30T00:00:00Z", new Date("2027-07-14T00:00:00Z"))).toBe("less than a month from today");
  });
});

describe("unknownRewards", () => {
  it("lists the rewards the file names that the partner does not have, with their row counts", () => {
    const errors = [
      { row: 4, code: "A", reason: "unknown reward 'Free McFlurry with any meal' for this partner" },
      { row: 5, code: "B", reason: "unknown reward 'Free McFlurry with any meal' for this partner" },
      { row: 6, code: "C", reason: "unknown reward 'Shake' for this partner" },
      { row: 7, code: "D", reason: "duplicate code in this file" },
    ];
    expect(unknownRewards(errors)).toEqual([
      { name: "Free McFlurry with any meal", rows: 2 },
      { name: "Shake", rows: 1 },
    ]);
  });
  it("is empty when every error is another kind", () => {
    expect(unknownRewards([{ row: 2, code: "", reason: "missing expiry date" }])).toEqual([]);
  });
});
