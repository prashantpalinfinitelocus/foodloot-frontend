import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("renders the title, description and action", () => {
    render(
      <EmptyState
        icon={<svg data-testid="icon" />}
        title="Nothing here just yet"
        description="Claim a reward to add to your wins"
        action={<button type="button">Browse rewards</button>}
      />,
    );
    expect(screen.getByTestId("icon")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nothing here just yet" })).toBeInTheDocument();
    expect(screen.getByText("Claim a reward to add to your wins")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Browse rewards" })).toBeInTheDocument();
  });

  it("omits optional parts", () => {
    render(<EmptyState icon={null} title="Empty" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
