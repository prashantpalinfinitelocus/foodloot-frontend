import { describe, expect, it } from "vitest";

import { formatFullDate, formatWait, withRupeeSign } from "./format";

describe("withRupeeSign", () => {
  it("shows Rs, Rs. and INR amounts with the rupee sign", () => {
    expect(withRupeeSign("Rs 249 before taxes")).toBe("₹249 before taxes");
    expect(withRupeeSign("Rs. 399")).toBe("₹399");
    expect(withRupeeSign("INR 100 or more")).toBe("₹100 or more");
  });

  it("leaves text that has no such amount alone", () => {
    expect(withRupeeSign("₹399 before taxes")).toBe("₹399 before taxes");
    expect(withRupeeSign("Orders above the minimum")).toBe("Orders above the minimum");
  });
});

describe("formatWait", () => {
  it.each([
    [1, "1 second"],
    [45, "45 seconds"],
    [60, "1 minute"],
    [2700, "45 minutes"],
    [3600, "1 hour"],
    [5880, "1 hour 38 minutes"],
    [7200, "2 hours"],
  ])("%i s reads as %s", (seconds, text) => {
    expect(formatWait(seconds)).toBe(text);
  });
});

describe("formatFullDate", () => {
  it("writes a day, month and year in IST, and nothing for a bad date", () => {
    expect(formatFullDate("2027-12-31")).toBe("31 Dec 2027");
    expect(formatFullDate("2027-12-31T20:00:00Z")).toBe("1 Jan 2028");
    expect(formatFullDate("nope")).toBe("");
  });
});
