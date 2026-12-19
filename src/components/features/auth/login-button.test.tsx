import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LoginButton } from "./login-button";

vi.mock("next/dynamic", () => ({
  default:
    () =>
    ({ open, onClose }: { open: boolean; onClose: () => void }) =>
      open ? (
        <div role="dialog">
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      ) : null,
}));

describe("LoginButton", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("opens the auth dialog when pressed", () => {
    render(<LoginButton />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("renders custom children", () => {
    render(<LoginButton>Login again</LoginButton>);
    expect(screen.getByRole("button", { name: "Login again" })).toBeInTheDocument();
  });

  it("opens on its own after the auto-open delay", () => {
    render(<LoginButton autoOpenAfterMs={2500} />);
    act(() => vi.advanceTimersByTime(2499));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("does not reopen on the timer once the user has opened and closed it", () => {
    render(<LoginButton autoOpenAfterMs={2500} />);
    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
