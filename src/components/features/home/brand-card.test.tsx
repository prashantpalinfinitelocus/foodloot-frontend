import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BrandCard } from "./brand-card";

vi.mock("@/components/common/app-view", () => ({
  ViewButton: ({ children }: { children: React.ReactNode }) => <button type="button">{children}</button>,
}));

const base = { id: "e2e-pizza", name: "E2E Pizza Co", offerCount: 2, logo: null };

describe("BrandCard", () => {
  it("draws the backend logo as-is for a partner created in the admin", () => {
    render(<BrandCard brand={{ ...base, logo: { src: "https://storage.googleapis.com/b/l.png", width: 110, height: 110 }, logoRemote: true }} />);
    expect(document.querySelector('img[src="https://storage.googleapis.com/b/l.png"]')).not.toBeNull();
    expect(screen.queryByTestId("brand-initial")).not.toBeInTheDocument();
  });

  it("shows a coloured initial chip, not an empty circle, when the partner has no logo", () => {
    render(<BrandCard brand={{ ...base, name: "QA Burger Barn", brandColor: "#e60012" }} />);
    const chip = screen.getByTestId("brand-initial");
    expect(chip).toHaveTextContent("Q");
    expect(chip).toHaveStyle({ backgroundColor: "#e60012" });
  });

  it("wraps a name onto a second line, then ends it in an ellipsis instead of stretching the tile", () => {
    render(<BrandCard brand={{ ...base, name: "Wow! Momo" }} />);
    const name = screen.getByTitle("Wow! Momo");
    expect(name).not.toHaveClass("truncate");
    expect(name).toHaveClass("line-clamp-2");
  });

  it("keeps a long partner name whole for screen readers and shows it in full on hover", () => {
    const name = "Barbeque Nation Express Kitchen";
    render(<BrandCard brand={{ ...base, name }} />);
    expect(screen.getByRole("button")).toHaveTextContent(name);
    expect(screen.getByTitle(name)).toHaveTextContent(name);
  });
});
