import { describe, expect, it } from "vitest";

import { peekVoucherText, voucherTemplateCsv } from "./file-peek";

describe("peekVoucherText", () => {
  it("counts rows, columns and the rewards a CSV names", () => {
    const csv = "code,expiry,reward\nA1,2028-01-14,Free garlic bread\nA2,2028-01-14,Free garlic bread\nA3,2028-01-14,Shake\n";
    expect(peekVoucherText("v.csv", csv)).toEqual({ rows: 3, columns: 3, rewards: 2 });
  });
  it("leaves rewards out when the file has no reward column", () => {
    expect(peekVoucherText("v.csv", "code,expiry\nA1,2028-01-14\n")).toEqual({ rows: 1, columns: 2, rewards: undefined });
  });
  it("reads a JSON array of rows", () => {
    const json = JSON.stringify([{ code: "A", reward: "X" }, { code: "B", reward: "Y" }, { code: "C", reward: "X" }]);
    expect(peekVoucherText("v.json", json)).toEqual({ rows: 3, columns: 2, rewards: 2 });
  });
  it("gives up quietly on Excel and broken JSON", () => {
    expect(peekVoucherText("v.xlsx", "")).toEqual({});
    expect(peekVoucherText("v.json", "{")).toEqual({});
  });
});

describe("voucherTemplateCsv", () => {
  it("has only code and expiry and an example expiry far past the 7-day minimum", () => {
    const csv = voucherTemplateCsv(new Date("2026-12-10T00:00:00Z"));
    const [header, ...rows] = csv.trim().split("\n");
    expect(header).toBe("code,expiry");
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      const [code, expiry] = row.split(",");
      expect(code?.length).toBeGreaterThanOrEqual(8);
      expect(code?.length).toBeLessThanOrEqual(12);
      expect(Date.parse(`${expiry}T00:00:00Z`) - Date.parse("2026-12-10T00:00:00Z")).toBeGreaterThan(7 * 86_400_000);
    }
  });
});
