import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageStatus } from "./page-status";

describe("PageStatus", () => {
  it("renders the eyebrow, title, description and actions", () => {
    render(
      <PageStatus
        eyebrow="404"
        title="Page not found"
        description="Nothing here."
        actions={<button type="button">Retry</button>}
      />,
    );

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByText("Nothing here.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("renders only the title when nothing else is given", () => {
    const { container } = render(<PageStatus title="Done" />);

    expect(screen.getByRole("heading", { name: "Done" })).toBeInTheDocument();
    expect(container.querySelectorAll("p")).toHaveLength(0);
  });
});
