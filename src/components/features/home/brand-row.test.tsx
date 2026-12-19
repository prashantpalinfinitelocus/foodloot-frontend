import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BrandRow } from "./brand-row";

vi.mock("./brand-card", () => ({ BrandCard: ({ brand }: { brand: { name: string } }) => <span>{brand.name}</span> }));

const brand = (id: string) => ({ id, name: `Brand ${id}`, offerCount: 1, logo: null });

describe("BrandRow", () => {
  it("keeps every partner in one sideways-scrolling row instead of wrapping when there are more than three", () => {
    render(<BrandRow brands={["a", "b", "c", "d", "e"].map(brand)} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    const list = screen.getByRole("list");
    expect(list.className).toContain("overflow-x-auto");
    expect(list.className).not.toContain("grid");
  });
});
