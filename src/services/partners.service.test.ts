// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server, STRAPI_TEST_URL } from "../../tests/msw/server";

import { getPartners, toPartner } from "./partners.service";

const media = (url: string, width: number, height: number) => ({ id: 1, documentId: "m", name: "x.png", url, width, height });

describe("getPartners", () => {
  it("reads partner-contents with populate=*, in sortOrder, with Strapi images", async () => {
    let query: URLSearchParams | null = null;
    server.use(
      http.get(`${STRAPI_TEST_URL}/api/partner-contents`, ({ request }) => {
        query = new URL(request.url).searchParams;
        return HttpResponse.json({
          data: [
            {
              id: 11,
              documentId: "d",
              slug: "dominos",
              partnerId: "dominos",
              name: "Domino's",
              brandColor: "#006491",
              redeemUrl: "https://www.dominos.co.in/",
              sortOrder: 1,
              logo: media("/uploads/logo.png", 52, 52),
              scene: media("/uploads/scene.png", 393, 290),
              food: media("https://cdn.test/pizza.png", 64, 60),
            },
            { id: 10, documentId: "w", slug: "wow-momo", partnerId: "wowMomo", name: "Wow! Momo", logo: null, scene: null, food: null },
            { id: 12, documentId: "b", slug: "burger-king", name: "Burger King" },
          ],
          meta: {},
        });
      }),
    );

    const partners = await getPartners();

    expect(query!.get("populate")).toBe("*");
    expect(query!.get("sort[0]")).toBe("sortOrder:asc");
    expect(partners).toEqual([
      {
        id: "dominos",
        name: "Domino's",
        brandColor: "#006491",
        redeemUrl: "https://www.dominos.co.in/",
        logo: { src: `${STRAPI_TEST_URL}/uploads/logo.png`, width: 52, height: 52 },
        scene: { src: `${STRAPI_TEST_URL}/uploads/scene.png`, width: 393, height: 290 },
        food: { src: "https://cdn.test/pizza.png", width: 64, height: 60 },
      },
      { id: "wowMomo", name: "Wow! Momo", brandColor: "", redeemUrl: "", logo: null, scene: null, food: null },
      { id: "burger-king", name: "Burger King", brandColor: "", redeemUrl: "", logo: null, scene: null, food: null },
    ]);
  });
});

describe("toPartner images", () => {
  const svg = { id: 2, documentId: "s", name: "logo.svg", url: "/uploads/logo.svg", mime: "image/svg+xml" };
  const dto = { id: 1, documentId: "d", slug: "dominos", partnerId: "dominos", name: "Domino's", scene: null, food: null };

  it("takes an SVG logo even when Strapi recorded no size for it", () => {
    const partner = toPartner({ ...dto, logo: { ...svg, width: null, height: null } } as never);
    expect(partner?.logo).toEqual({ src: `${STRAPI_TEST_URL}/uploads/logo.svg`, width: 512, height: 512 });
  });

  it("uses the recorded size of a PNG or SVG, and skips a raster without one", () => {
    expect(toPartner({ ...dto, logo: { ...svg, width: 40, height: 40 } } as never)?.logo?.width).toBe(40);
    const png = { ...svg, name: "logo.png", url: "/uploads/logo.png", mime: "image/png", width: null, height: null };
    expect(toPartner({ ...dto, logo: png } as never)?.logo).toBeNull();
  });
});
