// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server, STRAPI_TEST_URL } from "../../tests/msw/server";

import { getCampaign } from "./campaign.service";

describe("getCampaign", () => {
  it("maps GET /api/campaign: Loot amount and points, support email and phone", async () => {
    server.use(
      http.get(`${STRAPI_TEST_URL}/api/campaign`, () =>
        HttpResponse.json({
          data: {
            id: 3,
            documentId: "c",
            name: "Food Loot '27",
            tagline: "Scan. Earn. Eat free.",
            lootAmountInr: 9999,
            lootPoints: 54600,
            validTill: "2027-06-30",
            dailyCodeLimit: 2,
            supportEmail: "support@foodloot.in",
            supportPhone: "1800-000-0000",
          },
          meta: {},
        }),
      ),
    );

    expect(await getCampaign()).toEqual({
      name: "Food Loot '27",
      tagline: "Scan. Earn. Eat free.",
      lootAmountInr: 9999,
      lootPoints: 54600,
      validTill: "2027-06-30",
      dailyCodeLimit: 2,
      support: { email: "indiahelpline@coca-cola.com", phone: "1800 208 2653", phoneDial: "18002082653" },
    });
  });
});

describe("toCampaign support contacts", () => {
  it("keeps a real CMS number, and falls back to the PRD contacts for a missing or placeholder one", async () => {
    const { toCampaign } = await import("./campaign.service");
    expect(toCampaign({ supportPhone: "1800 111 2222", supportEmail: "a@b.co" } as never).support).toEqual({ email: "a@b.co", phone: "1800 111 2222", phoneDial: "18001112222" });
    expect(toCampaign({} as never).support).toEqual({ email: "indiahelpline@coca-cola.com", phone: "1800 208 2653", phoneDial: "18002082653" });
    expect(toCampaign({ supportEmail: "support@foodloot.in" } as never).support.email).toBe("indiahelpline@coca-cola.com");
    expect(toCampaign({ supportPhone: "1800-000-0000" } as never).support.phone).toBe("1800 208 2653");
  });
});
