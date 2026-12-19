import { describe, expect, it } from "vitest";

import { isCampaignOver } from "./campaign";

describe("isCampaignOver", () => {
  it("is over only after the last day ends, at midnight India time", () => {
    expect(isCampaignOver("2027-06-30", new Date("2027-06-30T23:59:59+05:30"))).toBe(false);
    expect(isCampaignOver("2027-06-30", new Date("2027-07-01T00:00:00+05:30"))).toBe(true);
    expect(isCampaignOver("2027-06-30", new Date("2026-12-02T10:00:00Z"))).toBe(false);
  });

  it("is never over without a valid date", () => {
    expect(isCampaignOver("", new Date("2099-01-01"))).toBe(false);
    expect(isCampaignOver("30/06/2027", new Date("2099-01-01"))).toBe(false);
  });
});
