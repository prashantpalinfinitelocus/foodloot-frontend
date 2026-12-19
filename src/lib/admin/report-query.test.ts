import { describe, expect, it } from "vitest";

import { periodRange, reportError, reportHref } from "./report-query";

const empty = { period: "last_7_days", from: "", to: "", partnerId: "", region: "", tier: "", rewardId: "", status: "" };

describe("report query", () => {
  it("builds the URL with only the chosen filters", () => {
    expect(reportHref(empty)).toBe("/admin/report?period=last_7_days");
    expect(reportHref({ ...empty, period: "custom", from: "2027-01-01", to: "2027-02-01", tier: "bite", status: "issued" })).toBe(
      "/admin/report?period=custom&from=2027-01-01&to=2027-02-01&tier=bite&status=issued",
    );
  });

  it("ignores dates unless the period is custom, and validates the range", () => {
    expect(reportHref({ ...empty, from: "2027-01-01" })).not.toContain("from");
    expect(reportError({ period: "custom", from: "", to: "" })).toBe("Pick both dates.");
    expect(reportError({ period: "custom", from: "2027-02-01", to: "2027-01-01" })).toMatch(/before/);
    expect(reportError({ period: "campaign", from: "", to: "" })).toBeUndefined();
  });
});

describe("periodRange for the whole campaign", () => {
  it("is the campaign start to end, never open-ended, before or after launch", () => {
    expect(periodRange("campaign", new Date("2026-12-10T05:00:00Z"), "2027-01-01", "2027-12-31")).toBe("1 Jan – 31 Dec");
    expect(periodRange("campaign", new Date("2027-06-10T05:00:00Z"), "2027-01-01", "2027-12-31")).toBe("1 Jan – 31 Dec");
  });
});
