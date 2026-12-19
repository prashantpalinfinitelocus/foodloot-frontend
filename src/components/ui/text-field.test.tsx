import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { TextField } from "./text-field";

describe("TextField", () => {
  it("labels the input and accepts typing", async () => {
    render(<TextField label="Your name*" />);
    const input = screen.getByLabelText("Your name*");
    await userEvent.type(input, "Aarav");
    expect(input).toHaveValue("Aarav");
  });

  it("shows a prefix and a hint linked to the input", () => {
    render(<TextField label="Mobile number" prefix="+91" hint="Your login" />);
    expect(screen.getByText("+91")).toBeInTheDocument();
    expect(screen.getByLabelText("Mobile number")).toHaveAccessibleDescription("Your login");
  });

  it("marks the input invalid and describes the error", () => {
    render(<TextField label="Email" error="Enter a valid email address." />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email address.");
  });
});
