import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OfferCardFace } from "./offer-card-face";

const partner = { name: "Domino's", logo: { src: "https://x.com/logo.png", width: 55, height: 55 }, scene: { src: "https://x.com/card.jpg", width: 400, height: 200 } };

describe("OfferCardFace", () => {
  it("shows the partner, tier chip, offer and points stub", () => {
    render(<OfferCardFace partner={partner} tier="feast" offer="Flat ₹50 off" stub="600 Points" unoptimized />);
    expect(screen.getByText("Domino's")).toBeInTheDocument();
    expect(screen.getByText("Feast")).toBeInTheDocument();
    expect(screen.getByText("Flat ₹50 off")).toBeInTheDocument();
    expect(screen.getByText("600 Points")).toBeInTheDocument();
  });

  it("serves arbitrary hosts as-is when unoptimized (admin previews), through the optimiser otherwise", () => {
    const { rerender } = render(<OfferCardFace partner={partner} tier="bite" offer="o" stub="s" unoptimized />);
    expect(document.querySelector('img[src="https://x.com/card.jpg"]')).not.toBeNull();
    rerender(<OfferCardFace partner={partner} tier="bite" offer="o" stub="s" />);
    expect(document.querySelector('img[src="https://x.com/card.jpg"]')).toBeNull();
  });

  it("renders without images", () => {
    render(<OfferCardFace partner={{ name: "X", logo: null, scene: null }} tier="treat" offer="o" stub="s" />);
    expect(document.querySelectorAll("img")).toHaveLength(0);
  });

  it("stretches a photo into the card window as Figma does, and crops an SVG (which would show bars) to the food", () => {
    const { rerender } = render(<OfferCardFace partner={partner} tier="bite" offer="o" stub="s" unoptimized />);
    const photo = document.querySelector<HTMLImageElement>('img[src="https://x.com/card.jpg"]');
    expect(photo?.className).toContain("object-fill");
    expect(photo?.parentElement?.className).toContain("h-[131.6%]");

    rerender(<OfferCardFace partner={{ ...partner, scene: { src: "https://x.com/card.svg", width: 400, height: 200 } }} tier="bite" offer="o" stub="s" unoptimized />);
    const svg = document.querySelector<HTMLImageElement>('img[src="https://x.com/card.svg"]');
    expect(svg?.className).not.toContain("object-fill");
    expect(svg?.className).toContain("object-[50%_85%]");
    expect(svg?.parentElement?.className).toContain("inset-y-0");
  });
});
