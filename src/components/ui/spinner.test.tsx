import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Spinner } from "./spinner";

describe("Spinner", () => {
  it("is announced to screen readers with a default label", () => {
    render(<Spinner />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });

  it("uses a custom label when given one", () => {
    render(<Spinner label="Loading deals" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading deals");
  });
});
