// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ADMIN_COOKIE, DEFAULT_ADMIN_OPTIONS } from "@/constants/admin";

import { BACKEND_TEST_URL, server } from "../../../tests/msw/server";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === ADMIN_COOKIE ? { value: "admin-jwt" } : undefined) }),
}));
// `cache` from react is not available outside a React render; run the function straight through.
vi.mock("react", async (importOriginal) => ({ ...(await importOriginal<typeof import("react")>()), cache: <T,>(fn: T) => fn }));

import { fetchVoucherReport, listAlerts } from "./dashboard.service";
import { createVoucherFeed, deleteVoucherFeed, listVoucherFeeds, syncVoucherFeed } from "./feeds.service";
import { getAdminOptions } from "./options.service";
import { createReward } from "./rewards.service";
import { lookupVoucher, uploadBatch } from "./vouchers.service";

const ok = (data: unknown) => HttpResponse.json({ success: true, data });

describe("getAdminOptions", () => {
  it("maps tiers with unlock points, regions and statuses from /admin/options", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/admin/options`, () =>
        ok({
          tiers: [{ key: "treat", unlock_points: 30, min_points: 30, max_points: 99 }, { key: "loot", unlock_points: 54600, min_points: 54600, max_points: 54600 }],
          regions: [{ value: "all", label: "All India" }, { value: "south_west", label: "South & West" }],
          reward_statuses: [{ value: "active", label: "Live" }],
          voucher_statuses: [{ value: "available", label: "Available" }],
          report_periods: [{ value: "campaign", label: "Whole campaign" }],
        }),
      ),
    );
    const options = await getAdminOptions();
    expect(options.tiers).toEqual([{ key: "treat", unlockPoints: 30, minPoints: 30, maxPoints: 99 }, { key: "loot", unlockPoints: 54600, minPoints: 54600, maxPoints: 54600 }]);
    expect(options.regions.map((r) => r.value)).toEqual(["all", "south_west"]);
    expect(options.reportPeriods[0]?.label).toBe("Whole campaign");
  });

  it("falls back to the built-in lists when the backend has no /admin/options yet", async () => {
    server.use(http.get(`${BACKEND_TEST_URL}/admin/options`, () => HttpResponse.json({ success: false, error: { code: "NOT_FOUND", message: "route not found" } }, { status: 404 })));
    expect((await getAdminOptions()).tiers).toEqual(DEFAULT_ADMIN_OPTIONS.tiers);
  });
});

describe("listAlerts", () => {
  it("maps the grouped to-do items with their action and route hint", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/admin/dashboard/alerts`, () =>
        ok([{ group: "urgent", kind: "sold_out", title: "Sold out", detail: "d", action: { label: "Add vouchers", target: "rewards/r1/vouchers" }, ref: "r1", severity: "critical", message: "m" }]),
      ),
    );
    expect(await listAlerts()).toEqual([
      { group: "urgent", kind: "sold_out", title: "Sold out", detail: "d", action: { label: "Add vouchers", target: "rewards/r1/vouchers" }, ref: "r1", severity: "critical", message: "m" },
    ]);
  });
});

describe("voucher report", () => {
  it("calls /admin/reports/voucher with the period and only the chosen filters", async () => {
    let url = "";
    server.use(
      http.get(`${BACKEND_TEST_URL}/admin/reports/voucher`, ({ request }) => {
        url = request.url;
        return new HttpResponse("xlsx", { headers: { "content-disposition": 'attachment; filename="FoodLoot_Vouchers_a_b.xlsx"' } });
      }),
    );
    const response = await fetchVoucherReport({ period: "custom", from: "2027-01-01", to: "2027-02-01", tier: "bite", partnerId: undefined });
    expect(new URL(url).searchParams.toString()).toBe("period=custom&from=2027-01-01&to=2027-02-01&tier=bite");
    expect(response.headers.get("content-disposition")).toContain("FoodLoot_Vouchers");
  });
});

describe("voucher lookup", () => {
  it("maps the effective status, batch, issue details and status history", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/admin/coupons/lookup`, ({ request }) => {
        expect(new URL(request.url).searchParams.get("code")).toBe("DOQ7-4K8P");
        return ok([
          {
            coupon: { id: "c1", reward_id: "r1", partner_id: "p1", code: "DOQ7-4K8P", status: "available", expires_at: "2028-01-02T00:00:00Z" },
            status: "issued", reward_name: "₹100 off", partner: "Domino's", expires_at: "2028-01-02T00:00:00Z",
            batch: { id: "b1", file_name: "dominos_batch3.csv", source: "file", uploaded_at: "2027-07-02T05:32:00Z", uploaded_by: "Riya Mehta", published_at: "2027-07-02T05:40:00Z" },
            user_mobile: "98XXXXXX10", issued_at: "2027-07-12T14:44:00Z", points_paid: 1200, claim_id: "FL-2207-88412", loot_set_id: "LS-0041",
            history: [{ status: "staged", label: "Uploaded", at: "2027-07-02T05:32:00Z" }, { status: "issued", label: "Issued", at: "2027-07-12T14:44:00Z", note: "Claim FL-2207-88412" }],
          },
        ]);
      }),
    );
    const [hit] = await lookupVoucher("DOQ7-4K8P");
    expect(hit).toMatchObject({ status: "issued", userMobile: "98XXXXXX10", pointsPaid: 1200, claimId: "FL-2207-88412", lootSetId: "LS-0041", batch: { fileName: "dominos_batch3.csv", uploadedBy: "Riya Mehta" } });
    expect(hit?.history.map((h) => h.label)).toEqual(["Uploaded", "Issued"]);
  });
});

describe("batch upload (new contract)", () => {
  it("sends partner_id alone with a layout and maps per-reward counts, source and uploader", async () => {
    let form: FormData | undefined;
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/coupon-batches`, async ({ request }) => {
        form = await request.formData();
        return ok({
          id: "b1", partner_id: "p1", source: "file", uploaded_by: "Riya", file_name: "multi.xlsx", status: "staged", total_rows: 10, valid_rows: 8, error_rows: 2,
          rewards: [{ reward_id: "r1", reward_name: "₹100 off", valid: 5 }, { reward_id: "r2", reward_name: "₹50 off", valid: 3 }],
          errors: [{ row: 4, code: "X", reason: "expiry date is required" }], created_at: "t",
        });
      }),
    );
    const batch = await uploadBatch({ partnerId: "p1", layout: { code: "Voucher No", expiry: "Valid Till" } }, new File(["x"], "multi.xlsx"));
    expect(form?.get("partner_id")).toBe("p1");
    expect(form?.has("reward_id")).toBe(false);
    expect(JSON.parse(String(form?.get("layout")))).toEqual({ code: "Voucher No", expiry: "Valid Till" });
    expect(batch).toMatchObject({ rewardId: "", partnerId: "p1", source: "file", uploadedBy: "Riya", errors: [{ row: 4 }] });
    expect(batch.rewards).toEqual([{ rewardId: "r1", rewardName: "₹100 off", valid: 5 }, { rewardId: "r2", rewardName: "₹50 off", valid: 3 }]);
  });
});

describe("voucher feeds", () => {
  const feed = { id: "f1", partner_id: "p1", name: "Dom", url: "https://api.x/v", has_access_key: true, active: true, last_synced_at: "2027-01-01T00:00:00Z", hours_since_sync: 26, last_new_vouchers: 4, created_at: "t" };

  it("creates (key sent, never returned), lists, syncs and deletes", async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/voucher-feeds`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ success: true, data: feed }, { status: 201 });
      }),
      http.get(`${BACKEND_TEST_URL}/admin/voucher-feeds`, () => ok([feed])),
      http.post(`${BACKEND_TEST_URL}/admin/voucher-feeds/f1/sync`, () => ok({ ...feed, last_new_vouchers: 9 })),
      http.post(`${BACKEND_TEST_URL}/admin/voucher-feeds/f1/delete`, () => new HttpResponse(null, { status: 204 })),
    );
    const created = await createVoucherFeed({ partnerId: "p1", name: "Dom", url: "https://api.x/v", accessKey: "secret" });
    expect(body).toEqual({ partner_id: "p1", name: "Dom", url: "https://api.x/v", access_key: "secret" });
    expect(created).toMatchObject({ id: "f1", hasAccessKey: true, hoursSinceSync: 26 });
    expect(JSON.stringify(created)).not.toContain("secret");
    expect((await listVoucherFeeds())[0]?.lastNewVouchers).toBe(4);
    expect((await syncVoucherFeed("f1")).lastNewVouchers).toBe(9);
    await expect(deleteVoucherFeed("f1")).resolves.toBeUndefined();
  });
});

describe("rewards with card image", () => {
  it("sends image_url and maps image_url / details_complete back", async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/rewards`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return ok({ id: "r1", partner_id: "p1", name: "n", tier: "bite", offer_text: "o", face_value_inr: 1, coupons_per_claim: 1, coin_cost: 1, image_url: "https://i/x.jpg", details_complete: false, regions: ["all"], starts_at: "a", ends_at: "b", status: "active", low_stock_level: 0, sort_order: 0, updated_at: "c" });
      }),
    );
    const reward = await createReward({ partnerId: "p1", name: "n", tier: "bite", offerText: "o", subtitle: "", minimumOrder: "", faceValueInr: 1, couponsPerClaim: 1, pointsCost: 1, terms: "", imageUrl: "https://i/x.jpg", regions: ["all"], startsAt: "a", endsAt: "b", lowStockLevel: 0 });
    expect(body.image_url).toBe("https://i/x.jpg");
    expect(reward).toMatchObject({ imageUrl: "https://i/x.jpg", detailsComplete: false });
  });
});

describe("pictures and deletes", () => {
  it("uploadAdminImage posts multipart `file` with the admin token and maps the stored picture", async () => {
    let auth = "";
    let sent: File | null = null;
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/uploads`, async ({ request }) => {
        auth = request.headers.get("authorization") ?? "";
        sent = (await request.formData()).get("file") as File;
        return HttpResponse.json({ success: true, data: { url: "https://storage.googleapis.com/b/x.png", name: "x.png", content_type: "image/png", size: 3 } }, { status: 201 });
      }),
    );
    const { uploadAdminImage } = await import("./uploads.service");
    const image = await uploadAdminImage(new File(["abc"], "x.png", { type: "image/png" }));
    expect(auth).toBe("Bearer admin-jwt");
    expect((sent as unknown as File).name).toBe("x.png");
    expect(image).toEqual({ url: "https://storage.googleapis.com/b/x.png", name: "x.png", contentType: "image/png", size: 3 });
  });

  it("uploadAdminImage surfaces a refusal as an ApiError", async () => {
    server.use(http.post(`${BACKEND_TEST_URL}/admin/uploads`, () => HttpResponse.json({ success: false, error: { code: "UNSUPPORTED", message: "no" } }, { status: 415 })));
    const { uploadAdminImage } = await import("./uploads.service");
    await expect(uploadAdminImage(new File(["a"], "x.png"))).rejects.toMatchObject({ status: 415 });
  });

  it("deleteReward sends ?force=true only when forced; deleteBatch and deletePartner hit their routes", async () => {
    const seen: string[] = [];
    const record = ({ request }: { request: Request }) => {
      seen.push(`${request.method} ${new URL(request.url).pathname.replace(/^.*\/admin/, "/admin")}${new URL(request.url).search}`);
      return ok(null);
    };
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/rewards/r1/delete`, record),
      http.post(`${BACKEND_TEST_URL}/admin/coupon-batches/b1/delete`, record),
      http.post(`${BACKEND_TEST_URL}/admin/partners/p1/delete`, record),
    );
    const { deleteReward } = await import("./rewards.service");
    const { deleteBatch } = await import("./vouchers.service");
    const { deletePartner } = await import("./partners.service");
    await deleteReward("r1");
    await deleteReward("r1", true);
    await deleteBatch("b1");
    await deletePartner("p1");
    expect(seen).toEqual(["POST /admin/rewards/r1/delete", "POST /admin/rewards/r1/delete?force=true", "POST /admin/coupon-batches/b1/delete", "POST /admin/partners/p1/delete"]);
  });

  it("creates and updates a partner with the picture link in logo_url", async () => {
    const bodies: Record<string, unknown>[] = [];
    const dto = { id: "p9", slug: "pizza", name: "Pizza", logo_url: "https://x.com/l.png", order_url: "https://order.pizza/", brand_color: "#e60012", show_low_stock: false, active: true };
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/partners`, async ({ request }) => (bodies.push((await request.json()) as Record<string, unknown>), ok(dto))),
      http.put(`${BACKEND_TEST_URL}/admin/partners/p9`, async ({ request }) => (bodies.push((await request.json()) as Record<string, unknown>), ok(dto))),
    );
    const { createPartner, updatePartner } = await import("./partners.service");
    const input = { slug: "pizza", name: "Pizza", logoUrl: "https://x.com/l.png", orderUrl: "https://order.pizza/", brandColor: "#e60012", showLowStock: false, active: true };
    expect((await createPartner(input)).logoUrl).toBe("https://x.com/l.png");
    await updatePartner("p9", input);
    expect(bodies[0]).toEqual({ slug: "pizza", name: "Pizza", logo_url: "https://x.com/l.png", order_url: "https://order.pizza/", brand_color: "#e60012", show_low_stock: false, active: true });
    expect(bodies[1]).toEqual(bodies[0]);
  });
});
