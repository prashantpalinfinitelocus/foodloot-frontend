import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PartnerLogo } from "./partner-logo";
import { stockTone } from "./rewards-table";
import { uploaderLabel } from "./vouchers-view";

describe("PartnerLogo", () => {
  it("shows the partner logo over the initial when there is one", () => {
    const { container } = render(<PartnerLogo name="Domino's" color="#006491" logoUrl="https://x.com/l.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://x.com/l.png");
    expect(container).toHaveTextContent("D");
  });
  it("is just the initial without a logo", () => {
    const { container } = render(<PartnerLogo name="Wow" color="#6A1B9A" />);
    expect(container.querySelector("img")).toBeNull();
  });
});

describe("uploaderLabel", () => {
  it("hides a raw admin id and keeps a readable name", () => {
    expect(uploaderLabel("0b2f1c56-3b1e-4a42-9a53-9a7a9f3d2c11")).toBe("–");
    expect(uploaderLabel("")).toBe("–");
    expect(uploaderLabel("riya@foodloot.in")).toBe("riya@foodloot.in");
  });
});

describe("stockTone", () => {
  it("is red at or under the low level, amber within twice it, dark otherwise", () => {
    expect(stockTone({ stock: 0, stockLow: false, lowStockLevel: 500 })).toBe("red");
    expect(stockTone({ stock: 412, stockLow: false, lowStockLevel: 500 })).toBe("red");
    expect(stockTone({ stock: 900, stockLow: false, lowStockLevel: 500 })).toBe("amber");
    expect(stockTone({ stock: 6310, stockLow: false, lowStockLevel: 500 })).toBe("dark");
  });
});
