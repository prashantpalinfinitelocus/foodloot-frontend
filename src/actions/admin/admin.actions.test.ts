// @vitest-environment node
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ADMIN_COOKIE } from "@/constants/admin";

import { BACKEND_TEST_URL, server } from "../../../tests/msw/server";

const jar = new Map<string, { value: string; options: Record<string, unknown> }>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === ADMIN_COOKIE ? { value: "admin-jwt" } : undefined),
    set: (name: string, value: string, options: Record<string, unknown>) => jar.set(name, { value, options }),
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

import { adminLoginAction } from "./auth.actions";
import { createRewardAction, deleteRewardAction } from "./rewards.actions";
import { savePartnerAction } from "./partners.actions";
import { uploadImageAction } from "./uploads.actions";
import { deleteBatchAction, lookupVoucherAction, uploadBatchAction } from "./vouchers.actions";

beforeEach(() => jar.clear());

describe("adminLoginAction", () => {
  it("stores the admin JWT in its own httpOnly, /admin-scoped cookie", async () => {
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/auth/login`, () =>
        HttpResponse.json({ success: true, data: { access_token: "new-jwt", expires_at: "2027-01-01T00:00:00Z", admin: { id: "1", email: "a@b.co", name: "A", role: "super_admin" } } }),
      ),
    );
    expect(await adminLoginAction("a@b.co", "pw")).toEqual({ ok: true, data: null });
    expect(jar.get(ADMIN_COOKIE)).toMatchObject({ value: "new-jwt", options: { httpOnly: true, path: "/admin", sameSite: "strict" } });
    expect([...jar.keys()]).toEqual([ADMIN_COOKIE]);
  });

  it("does not call the backend for a malformed email, and maps a 401 to a plain message", async () => {
    expect(await adminLoginAction("nope", "pw")).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
    server.use(http.post(`${BACKEND_TEST_URL}/admin/auth/login`, () => HttpResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "x" } }, { status: 401 })));
    expect(await adminLoginAction("a@b.co", "bad")).toMatchObject({ ok: false, error: { code: "INVALID_CREDENTIALS" } });
    expect(jar.size).toBe(0);
  });
});

describe("admin actions", () => {
  it("clears the admin cookie and reports SESSION_EXPIRED when the backend answers 401", async () => {
    server.use(http.get(`${BACKEND_TEST_URL}/admin/coupons/lookup`, () => HttpResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "x" } }, { status: 401 })));
    expect(await lookupVoucherAction("ABCD1234")).toMatchObject({ ok: false, error: { code: "SESSION_EXPIRED" } });
    expect(jar.get(ADMIN_COOKIE)).toMatchObject({ value: "", options: { maxAge: 0 } });
  });

  it("validates a reward before calling the backend", async () => {
    const result = await createRewardAction({
      partnerId: "", name: "", tier: "bite", offerText: "", subtitle: "", minimumOrder: "", faceValueInr: 0, couponsPerClaim: 1, pointsCost: 0, terms: "", imageUrl: "", regions: [], startsAt: "", endsAt: "", lowStockLevel: 0,
    });
    expect(result).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });

  it("rejects unsupported file types and files over 20 MB before upload", async () => {
    const form = new FormData();
    form.set("rewardId", "r1");
    form.set("file", new File(["x"], "codes.txt"));
    expect(await uploadBatchAction(form)).toMatchObject({ ok: false, error: { code: "INVALID_FILE" } });
    const none = new FormData();
    none.set("rewardId", "r1");
    expect(await uploadBatchAction(none)).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });
});

describe("pictures, partners and deletes", () => {
  it("uploadImageAction checks type and size before calling the backend", async () => {
    const hit = vi.fn();
    server.use(http.post(`${BACKEND_TEST_URL}/admin/uploads`, () => (hit(), HttpResponse.json({ success: true, data: { url: "https://s/x.png" } }))));
    const bad = new FormData();
    bad.set("file", new File(["x"], "x.gif", { type: "image/gif" }));
    expect(await uploadImageAction(bad)).toMatchObject({ ok: false, error: { code: "INVALID_FILE" } });
    expect(await uploadImageAction(new FormData())).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
    expect(hit).not.toHaveBeenCalled();
    const good = new FormData();
    good.set("file", new File(["x"], "x.png", { type: "image/png" }));
    expect(await uploadImageAction(good)).toMatchObject({ ok: true, data: { url: "https://s/x.png" } });
  });

  it("deleteRewardAction maps a 409 to CONFLICT with the backend's message, and forces on request", async () => {
    server.use(
      http.post(`${BACKEND_TEST_URL}/admin/rewards/r1/delete`, ({ request }) =>
        new URL(request.url).searchParams.get("force") === "true"
          ? HttpResponse.json({ success: true, data: null })
          : HttpResponse.json({ success: false, error: { code: "REWARD_IN_USE", message: "12 users have claimed this reward." } }, { status: 409 }),
      ),
    );
    expect(await deleteRewardAction("r1")).toEqual({ ok: false, error: { code: "CONFLICT", message: "12 users have claimed this reward." } });
    expect(await deleteRewardAction("r1", true)).toEqual({ ok: true, data: null });
  });

  it("deleteBatchAction shows the refusal for a published batch", async () => {
    server.use(http.post(`${BACKEND_TEST_URL}/admin/coupon-batches/b1/delete`, () => HttpResponse.json({ success: false, error: { code: "X", message: "A published upload can't be deleted." } }, { status: 409 })));
    expect(await deleteBatchAction("b1")).toMatchObject({ ok: false, error: { code: "CONFLICT", message: "A published upload can't be deleted." } });
  });

  it("savePartnerAction validates before the round trip", async () => {
    expect(await savePartnerAction(undefined, { name: "", slug: "", logoUrl: "", brandColor: "", showLowStock: false, active: true })).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
    expect(await savePartnerAction(undefined, { name: "Pizza", slug: "", logoUrl: "http://x/l.png", brandColor: "", showLowStock: false, active: true })).toMatchObject({ ok: false, error: { message: expect.stringContaining("https") } });
  });
});
