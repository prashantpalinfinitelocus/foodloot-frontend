import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LegalPage, withLink } from "./legal-page";

describe("LegalPage", () => {
  it("renders the title, headings, paragraphs and bullets", () => {
    render(
      <LegalPage
        title="Terms of Use"
        blocks={[
          { kind: "heading", content: "1. Scope" },
          { kind: "paragraph", content: "Some text." },
          { kind: "bullet", content: "A point." },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Terms of Use" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "1. Scope" })).toBeInTheDocument();
    expect(screen.getByText("Some text.")).toBeInTheDocument();
    expect(screen.getByText("A point.")).toBeInTheDocument();
  });

  it("withLink wraps the link text and leaves other text alone", () => {
    render(<p>{withLink("Read the Cookie Notice now", { text: "Cookie Notice", href: "https://x.test" })}</p>);
    expect(screen.getByRole("link", { name: "Cookie Notice" })).toHaveAttribute("href", "https://x.test");
    expect(withLink("plain", { text: "missing", href: "https://x.test" })).toBe("plain");
  });
});
