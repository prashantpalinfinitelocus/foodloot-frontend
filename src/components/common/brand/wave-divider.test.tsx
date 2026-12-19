import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { WaveDivider } from "./wave-divider";

describe("WaveDivider", () => {
  it("draws the block divider by default", () => {
    const { container } = render(<WaveDivider />);
    expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 400 100");
    expect(container.querySelector("rect")).toBeInTheDocument();
  });

  it("draws the free-floating ribbon with the given style", () => {
    const { container } = render(<WaveDivider variant="ribbon" style={{ top: 10 }} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("viewBox", "0 0 393 109");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveStyle({ top: "10px" });
    expect(container.querySelector("rect")).not.toBeInTheDocument();
  });
});
