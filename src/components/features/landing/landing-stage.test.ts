import { describe, expect, it } from "vitest";

import { ASSET_FILES } from "@/constants/assets";

import { DESKTOP_UNIT, LANDING_BACKGROUND, LANDING_BUBBLES, placeVars, stageBox, units } from "./landing-stage";

describe("landing stage", () => {
  it("expresses design units as a multiple of the --u scale", () => {
    expect(units(85)).toBe("calc(var(--u) * 85)");
  });

  it("builds absolute boxes from design coordinates", () => {
    expect(stageBox(67, 283, 260, 758)).toEqual({
      position: "absolute",
      left: "calc(var(--u) * 67)",
      top: "calc(var(--u) * 283)",
      width: "calc(var(--u) * 260)",
      height: "calc(var(--u) * 758)",
    });
    expect(stageBox(1, 2, 3)).not.toHaveProperty("height");
  });

  it("lists the five food bubbles, each drawn by an uploaded vector", () => {
    expect(LANDING_BUBBLES.map((bubble) => bubble.name)).toEqual(["burger", "noodles", "fries", "momo", "pizza"]);
    for (const { name, asset } of LANDING_BUBBLES) {
      expect(ASSET_FILES.landing[asset].name).toBe(`bubble-${name}.svg`);
    }
  });

  it("draws the background in CSS, charcoal fading darker to the corners", () => {
    expect(LANDING_BACKGROUND).toMatch(/^radial-gradient\(/);
    expect(LANDING_BACKGROUND).toContain("#212121 0%");
    expect(LANDING_BACKGROUND).toContain("#151515 100%");
  });

  it("scales the desktop composition to fit the 1440 × 900 frame in the viewport", () => {
    expect(DESKTOP_UNIT).toBe("min(100vw / 1440, 100dvh / 900)");
  });

  it("places an element on both frames through custom properties", () => {
    expect(placeVars({ x: 67, y: 283, w: 260, h: 758 }, { x: 800, y: 296, w: 390, h: 1136 })).toEqual({
      "--x": 67,
      "--y": 283,
      "--w": 260,
      "--h": 758,
      "--dx": 800,
      "--dy": 296,
      "--dw": 390,
      "--dh": 1136,
    });
    expect(placeVars({ x: 1, y: 2, w: 3 }, { x: 4, y: 5, w: 6 })).not.toHaveProperty("--h");
  });

  it("circles the bottle with the bubbles on the desktop frame", () => {
    for (const { desktop } of LANDING_BUBBLES) {
      expect(desktop.x).toBeGreaterThan(720);
      expect(desktop.size).toBeGreaterThanOrEqual(99);
    }
  });
});
