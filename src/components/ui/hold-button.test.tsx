import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { HoldButton } from "./hold-button";

describe("HoldButton", () => {
  it("confirms once the hold completes", async () => {
    const onConfirm = vi.fn();
    render(
      <HoldButton onConfirm={onConfirm} duration={30}>
        Hold to claim · 600 Points
      </HoldButton>,
    );

    const button = screen.getByRole("button", { name: "Hold to claim · 600 Points" });
    fireEvent.keyDown(button, { key: "Enter" });
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId("hold-fill").getAttribute("style")).toContain("calc(0 *");
  });

  it("does not confirm when released early", async () => {
    const onConfirm = vi.fn();
    render(
      <HoldButton onConfirm={onConfirm} duration={5000}>
        Hold
      </HoldButton>,
    );

    const button = screen.getByRole("button", { name: "Hold" });
    fireEvent.keyDown(button, { key: " " });
    fireEvent.keyUp(button, { key: " " });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByTestId("hold-fill").getAttribute("style")).toContain("calc(1 *");
  });

  it("ignores holds while disabled or busy and shows the busy label", () => {
    const onConfirm = vi.fn();
    const { rerender } = render(
      <HoldButton onConfirm={onConfirm} disabled>
        Hold
      </HoldButton>,
    );
    expect(screen.getByRole("button", { name: "Hold" })).toBeDisabled();

    rerender(
      <HoldButton onConfirm={onConfirm} busy busyLabel="Claiming">
        Hold
      </HoldButton>,
    );
    expect(screen.getByRole("button", { name: "Claiming" })).toHaveAttribute("aria-busy", "true");
  });

  it("sets the Loot label in the display face", () => {
    render(
      <HoldButton onConfirm={() => {}} variant="loot">
        Hold to claim
      </HoldButton>,
    );
    expect(screen.getByRole("button", { name: "Hold to claim" })).toHaveClass("font-display");
  });
});
