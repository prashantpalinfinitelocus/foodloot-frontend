import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SessionExpiredScreen } from "./session-expired-screen";

vi.mock("@/actions/auth.actions", () => ({ dismissSessionExpiredAction: vi.fn() }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));

describe("SessionExpiredScreen", () => {
  it("explains the logout and offers to log in again", () => {
    render(<SessionExpiredScreen />);
    expect(screen.getByRole("heading", { level: 1, name: "You’ve been logged out" })).toBeInTheDocument();
    expect(
      screen.getByText("For your security we sign you out after a while. Log in again to continue."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Login again" })).toBeInTheDocument();
  });

  it("has a back button to the start", () => {
    render(<SessionExpiredScreen />);
    expect(screen.getByRole("button", { name: "Back to the start" })).toHaveAttribute("type", "submit");
  });

  it("keeps the legal links on both the mobile strip and the desktop footer", () => {
    render(<SessionExpiredScreen />);
    expect(screen.getAllByRole("navigation", { name: "Legal" })).toHaveLength(2);
  });
});
