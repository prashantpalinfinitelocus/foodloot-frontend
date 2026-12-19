import { describe, expect, it } from "vitest";

import type { AdminAlert } from "@/types/admin";

import { alertHref, buildOverview, type OverviewInput } from "./overview-tasks";

const now = new Date("2026-12-08T10:00:00+05:30");

const alert = (over: Partial<AdminAlert>): AdminAlert => ({
  group: "urgent", kind: "sold_out", title: "t", detail: "d", action: { label: "Add vouchers", target: "rewards/r1/vouchers" }, ref: "r1", severity: "critical", message: "m", ...over,
});

const base: OverviewInput = {
  alerts: [],
  stock: [{ rewardId: "r1", rewardName: "₹100 off", partnerId: "p1", partnerName: "Domino's", tier: "bite", available: 412, expiringSoon: 3, lowLevel: 5, low: true, daysLeft: 1.2 }],
  partners: [{ id: "p1", slug: "dominos", name: "Domino's", logoUrl: "", brandColor: "#006491", showLowStock: true, active: true }],
  rewards: [],
  batches: [],
  feeds: [],
  now,
};

describe("alertHref", () => {
  it("turns the backend's route hints into admin URLs", () => {
    expect(alertHref({ label: "Add vouchers", target: "rewards/r1/vouchers" })).toBe("/admin/vouchers/add?reward=r1");
    expect(alertHref({ label: "View vouchers", target: "rewards/r1/vouchers" })).toBe("/admin/vouchers?reward=r1");
    expect(alertHref({ label: "Edit dates", target: "rewards/r1/edit" })).toBe("/admin/rewards/r1");
    expect(alertHref({ label: "Fix and upload", target: "coupon-batches/b1" })).toBe("/admin/vouchers/check/b1");
    expect(alertHref({ label: "Check link", target: "voucher-feeds/f1" })).toBe("/admin/vouchers/add?mode=api");
  });
});

describe("buildOverview", () => {
  it("keeps the backend's groups and adds the figure and partner badge", () => {
    const out = buildOverview({
      ...base,
      alerts: [
        alert({ kind: "stock_running_out", title: "Domino's ₹100 off runs out in 2 days" }),
        alert({ group: "watch", kind: "expiring_soon", title: "x" }),
        alert({ group: "done", kind: "upload_published", ref: "b9", title: "a.csv added", detail: "40 vouchers live · Riya, 9:12 AM", action: { label: "View", target: "rewards/r1/vouchers" } }),
      ],
    });
    expect(out.urgent[0]).toMatchObject({ figure: "2 days", figureTone: "red", lead: { kind: "partner", name: "Domino's" } });
    expect(out.watch[0]?.figure).toBe("3");
    expect(out.done[0]).toMatchObject({ figure: "40", figureTone: "ink", lead: { kind: "icon", icon: "check" } });
  });

  it("shows rows for a failed upload, hours for a stale feed, and an Edit dates item with days", () => {
    const out = buildOverview({
      ...base,
      batches: [{ id: "b1", rewardId: "r1", partnerId: "p1", source: "file", uploadedBy: "", rewards: [], fileName: "w.csv", status: "staged", totalRows: 40, validRows: 0, errorRows: 38, errors: [], samples: [], createdAt: "" }],
      feeds: [{ id: "f1", partnerId: "p1", name: "", url: "https://x", hasAccessKey: true, active: true, hoursSinceSync: 26, lastNewVouchers: 0, createdAt: "" }],
      rewards: [{ id: "r2", partnerId: "p1", name: "n", tier: "bite", offerText: "o", subtitle: "", minimumOrder: "", faceValueInr: 1, couponsPerClaim: 1, pointsCost: 1, terms: "", imageUrl: "", detailsComplete: true, regions: ["all"], startsAt: "", endsAt: "2026-12-14T12:00:00Z", status: "active", lowStockLevel: 0, sortOrder: 0, updatedAt: "" }],
      alerts: [
        alert({ kind: "failed_upload", ref: "b1", action: { label: "Fix and upload", target: "coupon-batches/b1" } }),
        alert({ group: "watch", kind: "feed_not_synced", ref: "f1", action: { label: "Check link", target: "voucher-feeds/f1" } }),
        alert({ group: "watch", kind: "reward_ends_soon", ref: "r2", action: { label: "Edit dates", target: "rewards/r2/edit" } }),
      ],
    });
    expect(out.urgent[0]?.figure).toBe("38 rows");
    expect(out.watch.map((t) => t.figure)).toEqual(["26 h", "7 days"]);
  });
});
