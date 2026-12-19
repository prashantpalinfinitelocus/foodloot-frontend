import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BurgerSilhouette, CopyCodeIcon, FriesSilhouette, LootLockIcon, PizzaSilhouette } from "./loot-icons";

describe("loot icons", () => {
  it.each([
    ["LootLockIcon", LootLockIcon],
    ["CopyCodeIcon", CopyCodeIcon],
    ["FriesSilhouette", FriesSilhouette],
    ["BurgerSilhouette", BurgerSilhouette],
    ["PizzaSilhouette", PizzaSilhouette],
  ])("%s is decorative and takes a size class", (_name, Icon) => {
    const { container } = render(<Icon className="size-9" />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("size-9");
  });
});
