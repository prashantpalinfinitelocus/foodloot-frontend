import { describe, expect, it } from "vitest";

import { buildRemovalPlan } from "./removal";
import { cardSubline, buildPartnerCards, regionsLabel, uploadState, uploadSubline, type UploadRow } from "./vouchers-overview";
import { peekVoucherText } from "./file-peek";
import { periodRange } from "./report-query";
import type { AdminPartner, AdminReward, AdminStock } from "@/types/admin";

const partner = { id: "p1", slug: "d", name: "Domino's", logoUrl: "", brandColor: "#006491", showLowStock: true, active: true } as AdminPartner;
const reward = { id: "r1", partnerId: "p1", offerText: "₹100 off", imageUrl: "https://x/i.jpg", regions: ["south_west"], tier: "feast" } as AdminReward;
const stock = [{ rewardId: "r1", partnerId: "p1", available: 412, expiringSoon: 3 }] as AdminStock[];
const upload: UploadRow = { id: "b1", fileName: "d3.csv", status: "published", rewardId: "r1", partnerId: "p1", partnerName: "Domino's", offer: "₹100 off", createdAt: "2027-07-02T05:00:00Z", regions: "South & West", total: 5000, available: 412 };

describe("vouchers overview", () => {
  it("builds one card per partner with rewards in the region", () => {
    const cards = buildPartnerCards({ partners: [partner], rewards: [reward], stock, issuedByPartner: { p1: 21410 }, region: "south_west" });
    expect(cards[0]).toMatchObject({ available: 412, issued: 21410, expiringSoon: 3, imageUrl: "https://x/i.jpg" });
    expect(buildPartnerCards({ partners: [partner], rewards: [reward], stock, issuedByPartner: {}, region: "north_east" })).toEqual([]);
    expect(cardSubline({ issued: 21410, expiringSoon: 0 })).toBe("21,410 issued · nothing expiring soon");
  });
  it("labels regions, sublines and states", () => {
    expect(regionsLabel(["all"], { all: "All India" })).toBe("All India");
    expect(uploadSubline(upload)).toBe("₹100 off · Domino's · 2 Jul 2027 · South & West");
    expect(uploadState(upload).label).toBe("Live");
    expect(uploadState({ ...upload, available: 0 }).label).toBe("None left");
    expect(uploadState({ ...upload, status: "staged" }).tone).toBe("amber");
  });
  it("plans a removal per scope with its count", () => {
    const base = { upload, code: "", stock, rewards: [reward], partners: [partner] };
    expect(buildRemovalPlan({ ...base, scope: "batch" })).toMatchObject({ ref: "b1", count: 412, buttonLabel: "Remove 412 vouchers" });
    expect(buildRemovalPlan({ ...base, scope: "reward" })).toMatchObject({ ref: "r1", count: 412 });
    expect(buildRemovalPlan({ ...base, scope: "partner" })).toMatchObject({ ref: "p1", partnerName: "Domino's" });
    expect(buildRemovalPlan({ ...base, scope: "code", code: " AB12 " })).toMatchObject({ ref: "AB12", buttonLabel: "Remove voucher" });
  });
});

describe("file peek and report ranges", () => {
  it("counts rows and columns of CSV and JSON", () => {
    expect(peekVoucherText("a.csv", 'code,expiry,"x,y"\n1,2,3\n4,5,6\n')).toEqual({ rows: 2, columns: 3 });
    expect(peekVoucherText("a.json", '[{"code":"1","expiry":"2"}]')).toEqual({ rows: 1, columns: 2 });
    expect(peekVoucherText("a.xlsx", "")).toEqual({});
  });
  it("shows the date range under each period", () => {
    const now = new Date("2027-07-14T06:00:00Z");
    expect(periodRange("last_7_days", now)).toBe("8–14 Jul");
    expect(periodRange("last_30_days", now)).toBe("15 Jun – 14 Jul");
    expect(periodRange("campaign", now)).toBe("1 Jan – 31 Dec");
  });
});
