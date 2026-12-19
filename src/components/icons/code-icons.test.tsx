import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BottleContourIcon, ClocheIcon, CodeEntryIcon, CoinIcon } from "./code-icons";

describe("code icons", () => {
  it.each([
    ["BottleContourIcon", BottleContourIcon],
    ["CodeEntryIcon", CodeEntryIcon],
    ["CoinIcon", CoinIcon],
    ["ClocheIcon", ClocheIcon],
  ])("%s renders a decorative 28px stroke icon", (name, Icon) => {
    const { container } = render(<Icon className="text-brand" />);
    const svg = container.querySelector("svg");
    expect(Icon.displayName).toBe(name);
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("viewBox", "0 0 28 28");
    expect(svg).toHaveClass("size-7", "text-brand");
    expect(svg?.querySelectorAll("path").length).toBeGreaterThan(0);
  });
});
