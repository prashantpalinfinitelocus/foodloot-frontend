import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LegalLink } from "./legal-link";

describe("LegalLink", () => {
  it("opens the document in a new tab, safely, and says so to screen readers", () => {
    render(
      <LegalLink href="https://datatrust.coca-cola.com/xg/en#global-privacy-notices" className="underline">
        Privacy Policy
      </LegalLink>,
    );
    const link = screen.getByRole("link", { name: "Privacy Policy (opens in a new tab)" });
    expect(link).toHaveAttribute("href", "https://datatrust.coca-cola.com/xg/en#global-privacy-notices");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("underline");
  });
});
