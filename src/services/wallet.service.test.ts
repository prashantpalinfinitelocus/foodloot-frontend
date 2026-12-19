// @vitest-environment node
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";

import { BACKEND_TEST_URL, server } from "../../tests/msw/server";

import { getWallet } from "./wallet.service";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "access-1" }) }),
}));

it("getWallet combines the balance with the signed history", async () => {
  server.use(
    http.get(`${BACKEND_TEST_URL}/wallet`, () =>
      HttpResponse.json({ success: true, data: { balance: 7620, total_earned: 9120, total_spent: 1500, coin_name: "sips", loot_threshold: 54600, loot_value_inr: 9999, loot_progress: 0.14, valid_till: "2027-12-31T00:00:00Z" } }),
    ),
    http.get(`${BACKEND_TEST_URL}/wallet/entries`, () =>
      HttpResponse.json({
        success: true,
        data: {
          total: 2, page: 1, page_size: 100,
          items: [
            { id: "e2", kind: "debit", amount: 900, reason: "reward_claim", title: "Domino's · Flat ₹150 off", reference: "FL-RD-3F9A21C4", balance_after: 7620, created_at: "2026-11-27T13:03:00Z" },
            { id: "e1", kind: "credit", amount: 200, reason: "code_redeemed", title: "Code added", reference: "FL-CR-11112222", balance_after: 8520, created_at: "2026-11-26T09:00:00Z" },
          ],
        },
      }),
    ),
  );
  const wallet = await getWallet();
  expect(wallet.balance).toBe(7620);
  expect(wallet.transactions.map((t) => t.points)).toEqual([-900, 200]);
  expect(wallet.transactions[0]).toMatchObject({ kind: "spent", title: "Domino's · Flat ₹150 off" });
});
