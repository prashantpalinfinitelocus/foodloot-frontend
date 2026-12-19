import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Bottle } from "./bottle";

let bottleSrc = "";

vi.mock("@/components/common/assets-provider", () => ({
  useAssets: () => ({
    bottle: { src: bottleSrc, width: 73, height: 192 },
    bottleHero: { src: bottleSrc, width: 229, height: 534 },
    bottleNoBg: { src: bottleSrc, width: 31, height: 80 },
  }),
}));

function bottleImage(src: string, variant?: "straight" | "hero" | "no-bg") {
  bottleSrc = src;
  const { container, unmount } = render(<Bottle variant={variant} coverLabel={false} />);
  const img = container.querySelector("img");
  const className = img?.className ?? "";
  unmount();
  return className;
}

describe("Bottle", () => {
  it("lays out an SVG upload exactly like a PNG one, for every variant", () => {
    for (const variant of ["straight", "hero", "no-bg"] as const) {
      expect(bottleImage("http://cms.test/uploads/bottle.svg", variant)).toBe(bottleImage("http://cms.test/uploads/bottle.png", variant));
    }
    expect(bottleImage("http://cms.test/uploads/bottle.svg")).toContain("w-auto");
  });
});
