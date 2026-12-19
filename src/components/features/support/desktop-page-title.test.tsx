import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DesktopPageTitle } from "./desktop-page-title";

describe("DesktopPageTitle", () => {
  it("shows the page title and subtitle", () => {
    render(<DesktopPageTitle title="FAQs" subtitle="Quick answers to what people ask most." />);
    expect(screen.getByRole("heading", { level: 1, name: "FAQs" })).toBeInTheDocument();
    expect(screen.getByText("Quick answers to what people ask most.")).toBeInTheDocument();
  });

  it("leaves the subtitle out when there is none", () => {
    const { container } = render(<DesktopPageTitle title="FAQs" />);
    expect(container.querySelectorAll("p")).toHaveLength(0);
  });
});
