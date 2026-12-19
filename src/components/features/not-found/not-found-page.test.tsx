import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NotFoundPage } from "./not-found-page";

describe("NotFoundPage", () => {
  it("keeps the brand bar and the legal strip, with the way home", () => {
    render(<NotFoundPage logo={{ src: "/images/logo.png", width: 120, height: 40 }} />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("img", { name: "Coca-Cola" })).toBeInTheDocument();
    // The uploaded file as-is, not a resized copy from the image service.
    expect(screen.getByRole("img", { name: "Coca-Cola" })).toHaveAttribute("src", "/images/logo.png");
    expect(screen.getByRole("img", { name: "Coca-Cola" })).not.toHaveAttribute("srcset");
    expect(screen.getByRole("link", { name: /food loot home page/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("still offers the way home without the logo", () => {
    render(<NotFoundPage logo={null} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
  });
});
