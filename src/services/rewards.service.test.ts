// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

import { BACKEND_TEST_URL, server } from "../../tests/msw/server";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "access-1" }) }),
}));

import {
  claimLoot,
  claimReward,
  getCatalogue,
  getCatalogueCounts,
  getHomePartners,
  getLoot,
  getWins,
  LootPartnerUnavailableError,
  toPartnerId,
  toReward,
} from "./rewards.service";

const partner = { id: "11111111-1111-4111-8111-111111111111", slug: "dominos", name: "Domino's", logo_url: "", brand_color: "#006491" };
const reward = {
  id: "r1",
  partner,
  name: "Flat ₹150 off",
  tier: "bite",
  offer_text: "Flat ₹150 off",
  subtitle: "Any medium pizza",
  minimum_order: "₹399 before taxes",
  valid_till: "2027-05-13T00:00:00Z",
  face_value_inr: 150,
  coupons_per_claim: 1,
  coin_cost: 900,
  terms: "",
  eligible: true,
  sold_out: false,
  low_stock: true,
};
const win = {
  coupon_id: "c1", code: "DOQ7-4K8P", claim_id: "cl1", reference: "FL-RD-3F9A21C4", reward_id: "r1", partner_id: partner.id,
  partner_slug: "dominos", partner_name: "Domino's", reward_name: "Flat ₹150 off", offer_text: "", subtitle: "Any medium pizza",
  terms: "", tier: "bite", face_value_inr: 150, points_paid: 900, issued_at: "2026-11-13T10:00:00Z", expires_at: "2027-05-13T10:00:00Z",
};
const ok = (data: unknown) => HttpResponse.json({ success: true, data });
const fail = (status: number, code: string) =>
  HttpResponse.json({ success: false, error: { code, message: code } }, { status });

describe("rewards.service", () => {
  it("getCatalogue maps the rewards, sends the filters and keeps partners created in the admin", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let params: URLSearchParams | undefined;
    server.use(
      http.get(`${BACKEND_TEST_URL}/rewards`, ({ request }) => {
        params = new URL(request.url).searchParams;
        return ok({ rewards: [reward, { ...reward, id: "r2", partner: { ...partner, slug: "kfc" } }], balance: 500, total: 2 });
      }),
    );
    const catalogue = await getCatalogue({ tier: "bite" }, 1);
    expect(params?.get("tier")).toBe("bite");
    expect(catalogue).toMatchObject({ balance: 500, page: 1, total: 2, hasMore: false });
    expect(catalogue.rewards).toHaveLength(2);
    expect(catalogue.rewards[0]).toMatchObject({ id: "r1", partnerId: "dominos", points: 900, stock: "few" });
    expect(catalogue.rewards[1]).toMatchObject({ id: "r2", partnerId: "kfc" });
  });

  it("maps an unknown partner and the reward picture instead of dropping the reward", () => {
    const mapped = toReward({
      ...reward,
      id: "r9",
      image_url: "https://storage.googleapis.com/b/card.jpg",
      partner: { id: "p9", slug: "e2e-pizza", name: "E2E Pizza Co", logo_url: "https://storage.googleapis.com/b/logo.png", brand_color: "#e60012" },
    } as never);
    expect(mapped).toMatchObject({
      id: "r9",
      partnerId: "e2e-pizza",
      imageUrl: "https://storage.googleapis.com/b/card.jpg",
      partnerInfo: { name: "E2E Pizza Co", logo: "https://storage.googleapis.com/b/logo.png", brandColor: "#e60012" },
    });
    expect(toPartnerId("Wow-Momo")).toBe("wowMomo");
    expect(toPartnerId("e2e-pizza")).toBe("e2e-pizza");
    expect(toPartnerId("  ")).toBeUndefined();
  });

  it("greys out a Loot the user has already claimed, as Claimed, so it cannot be claimed again", () => {
    expect(toReward({ ...reward, tier: "loot", reason: "loot_claimed" } as never)).toMatchObject({ stock: "soldOut", unavailableLabel: "Claimed" });
  });

  it("getCatalogue keeps Treat rewards", async () => {
    server.use(http.get(`${BACKEND_TEST_URL}/rewards`, () => ok({ rewards: [{ ...reward, tier: "treat" }], balance: 0, total: 1 })));
    const catalogue = await getCatalogue({ tier: "treat" }, 1);
    expect(catalogue.rewards[0]).toMatchObject({ id: "r1", tier: "treat" });
  });

  it("getCatalogueCounts counts each of the four tiers", async () => {
    const totals: Record<string, number> = { treat: 5, bite: 4, feast: 3, loot: 2 };
    server.use(
      http.get(`${BACKEND_TEST_URL}/rewards`, ({ request }) =>
        ok({ rewards: [], balance: 0, total: totals[new URL(request.url).searchParams.get("tier") ?? ""] }),
      ),
    );
    await expect(getCatalogueCounts()).resolves.toEqual({ treat: 5, bite: 4, feast: 3, loot: 2 });
  });

  it("getCatalogueCounts counts Treat as empty when the backend rejects it, keeping the other tiers", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    server.use(
      http.get(`${BACKEND_TEST_URL}/rewards`, ({ request }) =>
        new URL(request.url).searchParams.get("tier") === "treat"
          ? fail(400, "VALIDATION_ERROR")
          : ok({ rewards: [], balance: 0, total: 1 }),
      ),
    );
    await expect(getCatalogueCounts()).resolves.toEqual({ treat: 0, bite: 1, feast: 1, loot: 1 });
  });

  it("getWins maps a page of coupons", async () => {
    server.use(http.get(`${BACKEND_TEST_URL}/wins`, () => ok({ items: [win], page: 1, page_size: 20, total: 1 })));
    const page = await getWins();
    expect(page).toMatchObject({ page: 1, total: 1, hasMore: false });
    expect(page.wins).toMatchObject([{ code: "DOQ7-4K8P", ref: "FL-RD-3F9A21C4", pointsPaid: 900 }]);
  });

  it("claimReward posts with the Idempotency-Key and returns the wins and balance", async () => {
    let key: string | null = null;
    server.use(
      http.post(`${BACKEND_TEST_URL}/rewards/r1/claim`, ({ request }) => {
        key = request.headers.get("idempotency-key");
        return ok({
          claim_id: "cl1", reference: "FL-RD-3F9A21C4", reward, balance: 100, replayed: false,
          coupons: [{ id: "c1", code: "DOQ7-4K8P", expires_at: "2027-05-13T00:00:00Z" }],
        });
      }),
    );
    const outcome = await claimReward("r1", "key-1");
    expect(key).toBe("key-1");
    expect(outcome.balance).toBe(100);
    expect(outcome.wins).toMatchObject([{ code: "DOQ7-4K8P", ref: "FL-RD-3F9A21C4", pointsPaid: 900 }]);
  });

  it("claimReward lets a rejected claim through as an ApiError", async () => {
    server.use(http.post(`${BACKEND_TEST_URL}/rewards/r1/claim`, () => fail(409, "SOLD_OUT")));
    const error = await claimReward("r1", "key-2").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409 });
  });

  it("claimLoot claims from the picked partner and returns every coupon", async () => {
    let body: unknown;
    server.use(
      http.get(`${BACKEND_TEST_URL}/loot`, () =>
        ok({ unlocked: true, already_claimed: false, value_inr: 9999, balance: 60000, options: [{ ...reward, id: "loot-1", tier: "loot" }] }),
      ),
      http.post(`${BACKEND_TEST_URL}/loot/claim`, async ({ request }) => {
        body = await request.json();
        return ok({
          claim_id: "cl9", reference: "FL-LT-0000AAAA", balance: 1400, replayed: false,
          reward: { ...reward, tier: "loot", coupons_per_claim: 3, face_value_inr: 3333, coin_cost: 54600 },
          coupons: ["A", "B", "C"].map((code) => ({ id: code, code, expires_at: "2027-06-01T00:00:00Z" })),
        });
      }),
    );
    const { loot, balance } = await claimLoot("dominos", "key-3");
    expect(body).toEqual({ partner_id: partner.id });
    expect(balance).toBe(1400);
    expect(loot.rewards.map((item) => item.code)).toEqual(["A", "B", "C"]);
    expect(loot).toMatchObject({ partnerId: "dominos", total: 9999, validTill: "2027-06-01T00:00:00Z" });
  });

  it("getHomePartners keeps the backend logo link and brand colour of each partner", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/home/partners`, () =>
        ok([{ partner: { id: "p9", slug: "e2e-pizza", name: "E2E Pizza Co", logo_url: "https://x.com/l.png", brand_color: "#e60012" }, offer_count: 2 }]),
      ),
    );
    expect(await getHomePartners()).toEqual([
      { id: "e2e-pizza", partnerRef: "p9", name: "E2E Pizza Co", offerCount: 2, logo: null, logoUrl: "https://x.com/l.png", brandColor: "#e60012" },
    ]);
  });

  it("getHomePartners lists McDonald's, Domino's, Wow! Momo whatever order the backend sends", async () => {
    const entry = (slug: string, name: string) => ({ partner: { id: slug, slug, name }, offer_count: 1 });
    server.use(
      http.get(`${BACKEND_TEST_URL}/home/partners`, () =>
        ok([entry("dominos", "Domino's"), entry("e2e-pizza", "E2E"), entry("wow-momo", "Wow! Momo"), entry("mcdonalds", "McDonald's")]),
      ),
    );
    expect((await getHomePartners()).map((brand) => brand.name)).toEqual(["McDonald's", "Domino's", "Wow! Momo", "E2E"]);
  });

  it("getLoot maps each option's partner, picture, coupon count and value", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/loot`, () =>
        ok({
          unlocked: true,
          value_inr: 9999,
          options: [{ ...reward, tier: "loot", coupons_per_claim: 3, face_value_inr: 3333, image_url: "https://x.com/c.jpg", partner: { id: "p9", slug: "qa-burger", name: "QA Burger Barn", logo_url: "https://x.com/l.png", brand_color: "#f00" } }],
        }),
      ),
    );
    const status = await getLoot();
    expect(status.partners).toEqual(["qa-burger"]);
    expect(status.options).toEqual([
      { partnerId: "qa-burger", partnerInfo: { name: "QA Burger Barn", logo: "https://x.com/l.png", brandColor: "#f00" }, imageUrl: "https://x.com/c.jpg", count: 3, faceValueInr: 3333, validTill: "2027-05-13T00:00:00Z" },
    ]);
  });

  it("claimLoot rejects a partner the Loot doesn't offer", async () => {
    server.use(http.get(`${BACKEND_TEST_URL}/loot`, () => ok({ unlocked: true, options: [] })));
    await expect(claimLoot("wowMomo", "key-4")).rejects.toBeInstanceOf(LootPartnerUnavailableError);
  });
});
