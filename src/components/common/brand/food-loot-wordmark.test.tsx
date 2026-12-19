import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AssetsProvider } from "@/components/common/assets-provider";
import { resolveAssets } from "@/lib/media/resolve-assets";

import { FoodLootWordmark } from "./food-loot-wordmark";

const LIGHT_SRC = "https://cms.example.com/uploads/food_loot_wordmark_light.svg";

describe("FoodLootWordmark", () => {
  it("renders the white artwork from the media library for dark backgrounds, as a heading", () => {
    const assets = { ...resolveAssets([]), wordmarkLight: { src: LIGHT_SRC, width: 196, height: 185 } };
    render(
      <AssetsProvider assets={assets}>
        <FoodLootWordmark tone="light" asHeading />
      </AssetsProvider>,
    );
    const heading = screen.getByRole("heading", { level: 1, name: "Coke Food Loot" });
    // SVGs skip the image optimizer, so the library URL is used as it is.
    expect(heading.querySelector("img")).toHaveAttribute("src", LIGHT_SRC);
  });

  it("keeps the white wordmark's name as hidden text until it is uploaded", () => {
    render(<FoodLootWordmark tone="light" asHeading />);
    expect(screen.getByRole("heading", { level: 1, name: "Coke Food Loot" }).querySelector("img")).toBeNull();
  });

  it("falls back to hidden text when the dark artwork is not loaded", () => {
    render(<FoodLootWordmark />);
    expect(screen.getByText("Coke Food Loot")).toHaveClass("sr-only");
  });
});
