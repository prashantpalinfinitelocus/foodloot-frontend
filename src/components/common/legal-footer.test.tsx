import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LegalFooter } from "./legal-footer";

describe("LegalFooter", () => {
  it("links to the T&Cs and privacy policy in a new tab and shows the trademark notice", () => {
    render(<LegalFooter />);
    const terms = screen.getByRole("link", { name: "T&C* (opens in a new tab)" });
    const privacy = screen.getByRole("link", { name: "Privacy Policy (opens in a new tab)" });
    expect(terms).toHaveAttribute("href", "/terms-and-conditions");
    expect(privacy).toHaveAttribute("href", "https://datatrust.coca-cola.com/xg/en#global-privacy-notices");
    for (const link of [terms, privacy]) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(screen.getByText(/Trademark owner: The Coca-Cola Company/i)).toBeInTheDocument();
  });
});
