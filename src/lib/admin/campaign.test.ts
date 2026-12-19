import { describe, expect, it } from "vitest";

import { campaignProgress } from "./campaign";

describe("campaignProgress", () => {
  it("is day 1 on 1 Jan 2027 IST and day 195 on 14 Jul", () => {
    expect(campaignProgress(new Date("2027-01-01T00:00:00+05:30"))).toMatchObject({ phase: "live", day: 1, totalDays: 365 });
    expect(campaignProgress(new Date("2027-07-14T12:00:00+05:30"))).toMatchObject({ phase: "live", day: 195 });
  });

  it("reports upcoming before the start and ended after 31 Dec", () => {
    expect(campaignProgress(new Date("2026-12-08T10:00:00+05:30")).phase).toBe("upcoming");
    expect(campaignProgress(new Date("2028-01-01T10:00:00+05:30")).phase).toBe("ended");
  });
});
