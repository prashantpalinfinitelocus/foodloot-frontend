// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ADMIN_COOKIE } from "@/constants/admin";

import { BACKEND_TEST_URL, server } from "../../../tests/msw/server";

const sent: { auth?: string | null } = {};
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === ADMIN_COOKIE ? { value: "admin-jwt" } : undefined) }),
}));

import type { AdminReward } from "@/types/admin";

import { listRewards, rewardDisplayStatus, toRewardRows } from "./rewards.service";
import { fetchBatchErrorsCsv, uploadBatch } from "./vouchers.service";

const ok = (data: unknown) => HttpResponse.json({ success: true, data });

describe("admin rewards service", () => {
  it("sends the admin token only and maps Points cost, tier and regions", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/admin/rewards`, ({ request }) => {
        sent.auth = request.headers.get("authorization");
        return ok([
          { id: "r1", partner_id: "p1", name: "n", tier: "treat", offer_text: "₹50 off", face_value_inr: 50, coupons_per_claim: 1, coin_cost: 300, regions: ["south_west"], starts_at: "a", ends_at: "b", status: "paused", low_stock_level: 5, sort_order: 0, updated_at: "c" },
          { id: "r2", partner_id: "p1", name: "n", tier: "weird", offer_text: "x", face_value_inr: 1, coupons_per_claim: 1, coin_cost: 1, starts_at: "a", ends_at: "b", status: "active", low_stock_level: 0, sort_order: 0, updated_at: "c" },
        ]);
      }),
    );
    const rewards = await listRewards();
    expect(sent.auth).toBe("Bearer admin-jwt");
    expect(rewards[0]).toMatchObject({ tier: "treat", pointsCost: 300, regions: ["south_west"], status: "paused" });
    expect(rewards[1]).toMatchObject({ tier: "bite", regions: ["all"] });
  });

  it("derives Live / Paused / Sold out from status and stock", () => {
    const base: AdminReward = { id: "r", partnerId: "p", name: "n", tier: "bite", status: "active", offerText: "o", subtitle: "", minimumOrder: "", faceValueInr: 1, couponsPerClaim: 1, pointsCost: 1, terms: "", imageUrl: "", detailsComplete: true, regions: ["all"], startsAt: "", endsAt: "", lowStockLevel: 0, sortOrder: 0, updatedAt: "" };
    const rows = toRewardRows(
      [{ ...base, id: "a", status: "active" }, { ...base, id: "b", status: "active" }, { ...base, id: "c", status: "paused" }],
      [{ id: "p", slug: "s", name: "Dom", logoUrl: "", brandColor: "", showLowStock: true, active: true }],
      [{ rewardId: "a", rewardName: "", partnerId: "p", partnerName: "Dom", tier: "bite", available: 5, expiringSoon: 0, lowLevel: 1, low: false }],
    );
    expect(rows.map((r) => r.displayStatus)).toEqual(["live", "sold_out", "paused"]);
    expect(rows[0]?.partnerName).toBe("Dom");
  });
});

describe("reward display status", () => {
  const base: AdminReward = { id: "r", partnerId: "p", name: "n", tier: "bite", status: "active", offerText: "o", subtitle: "", minimumOrder: "", faceValueInr: 1, couponsPerClaim: 1, pointsCost: 100, terms: "", imageUrl: "", detailsComplete: true, regions: ["all"], startsAt: "2027-01-01T00:00:00Z", endsAt: "2027-12-31T00:00:00Z", lowStockLevel: 0, sortOrder: 0, updatedAt: "" };
  const now = new Date("2027-06-01T00:00:00Z");

  it("trusts the backend status when it sends one", () => {
    expect(rewardDisplayStatus({ ...base, apiStatus: "scheduled" }, 5, now)).toBe("scheduled");
    expect(rewardDisplayStatus({ ...base, apiStatus: "ended" }, 5, now)).toBe("ended");
  });

  it("marks an unfinished reward as needing details, even when the backend calls it scheduled (QA RV-02)", () => {
    expect(rewardDisplayStatus({ ...base, detailsComplete: false, apiStatus: "scheduled" }, 0, now)).toBe("needs_details");
    expect(rewardDisplayStatus({ ...base, detailsComplete: false }, 5, now)).toBe("needs_details");
  });

  it("computes it from dates, pause and stock when the field is missing", () => {
    expect(rewardDisplayStatus(base, 5, now)).toBe("live");
    expect(rewardDisplayStatus(base, 0, now)).toBe("sold_out");
    expect(rewardDisplayStatus({ ...base, status: "paused" }, 5, now)).toBe("paused");
    expect(rewardDisplayStatus({ ...base, startsAt: "2027-09-01T00:00:00Z" }, 5, now)).toBe("scheduled");
    expect(rewardDisplayStatus({ ...base, endsAt: "2027-05-01T00:00:00Z" }, 5, now)).toBe("ended");
  });
});

describe("admin vouchers service", () => {
  it("uploads the file as multipart with reward_id and returns the checked batch", async () => {
    let fields: Record<string, string> = {};
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/coupon-batches`, async ({ request }) => {
        const form = await request.formData();
        fields = { reward_id: String(form.get("reward_id")), file: (form.get("file") as File).name, auth: request.headers.get("authorization") ?? "" };
        return ok({ id: "b1", reward_id: "r1", file_name: "a.csv", status: "staged", total_rows: 3, valid_rows: 2, error_rows: 1, errors: [{ row: 3, code: "X", reason: "duplicate" }], created_at: "t" });
      }),
    );
    const batch = await uploadBatch({ rewardId: "r1" }, new File(["code\nAAAA1111\n"], "a.csv", { type: "text/csv" }));
    expect(fields).toEqual({ reward_id: "r1", file: "a.csv", auth: "Bearer admin-jwt" });
    expect(batch).toMatchObject({ id: "b1", validRows: 2, errorRows: 1, errors: [{ row: 3, reason: "duplicate" }] });
  });

  it("surfaces a rejected upload as an ApiError", async () => {
    server.use(http.post(`${BACKEND_TEST_URL}/admin/coupon-batches`, () => HttpResponse.json({ success: false, error: { code: "INVALID_INPUT", message: "bad" } }, { status: 400 })));
    await expect(uploadBatch({ rewardId: "r1" }, new File(["x"], "a.csv"))).rejects.toMatchObject({ status: 400, code: "INVALID_INPUT" });
  });

  it("downloads the rejected rows as CSV text", async () => {
    server.use(http.get(`${BACKEND_TEST_URL}/admin/coupon-batches/b1/errors.csv`, () => new HttpResponse("row,code,reason\n3,X,dup\n", { headers: { "content-type": "text/csv" } })));
    await expect(fetchBatchErrorsCsv("b1")).resolves.toEqual({ filename: "errors-b1.csv", body: "row,code,reason\n3,X,dup\n" });
  });
});
