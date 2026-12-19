import { describe, expect, it } from "vitest";

import type { Partner } from "@/types/partners";

import { createPartnerResolver } from "./partner-resolver";

const dominos: Partner = { id: "dominos", name: "Domino's", brandColor: "#006491", redeemUrl: "", logo: { src: "/l.png", width: 40, height: 40 }, scene: { src: "/s.png", width: 400, height: 200 }, food: null };

describe("createPartnerResolver", () => {
  it("keeps local artwork for a known partner the backend sent nothing about", () => {
    expect(createPartnerResolver([dominos], [])("dominos")).toBe(dominos);
  });

  it("prefers the backend logo, name and colour but keeps the local scene", () => {
    const resolve = createPartnerResolver([dominos], [{ partnerId: "dominos", partnerInfo: { name: "Domino's Pizza", logo: "https://x.com/logo.png", brandColor: "#111111" } }]);
    expect(resolve("dominos")).toMatchObject({ name: "Domino's Pizza", brandColor: "#111111", logo: { src: "https://x.com/logo.png" }, logoRemote: true, scene: dominos.scene });
  });

  it("resolves a partner created in the admin that has no content entry", () => {
    const resolve = createPartnerResolver([dominos], [{ partnerId: "e2e-pizza", partnerInfo: { name: "E2E Pizza Co", logo: "https://x.com/e2e.png", brandColor: "#e60012" } }]);
    expect(resolve("e2e-pizza")).toMatchObject({ id: "e2e-pizza", name: "E2E Pizza Co", logo: { src: "https://x.com/e2e.png" }, scene: null });
    expect(resolve("nobody")).toMatchObject({ id: "nobody", name: "", logo: null });
  });
});

describe("order link", () => {
  it("prefers the backend order_url over the content-list redeem link", () => {
    const resolve = createPartnerResolver([{ ...dominos, redeemUrl: "https://old.example" }], [{ partnerId: "dominos", partnerInfo: { name: "Domino's", orderUrl: "https://order.example" } }]);
    expect(resolve("dominos").redeemUrl).toBe("https://order.example");
    expect(createPartnerResolver([{ ...dominos, redeemUrl: "https://old.example" }], [])("dominos").redeemUrl).toBe("https://old.example");
  });
});
