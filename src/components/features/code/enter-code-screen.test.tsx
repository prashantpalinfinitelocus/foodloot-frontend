import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ButtonHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EnterCodeScreen } from "./enter-code-screen";
import { WhereIsMyCode } from "./where-is-my-code";

const open = vi.fn();
vi.mock("@/actions/code.actions", () => ({ submitCodeAction: vi.fn() }));
vi.mock("@/components/common/app-data", () => ({ useAppData: () => ({ addPoints: vi.fn(), user: { mobile: "9999222200" } }) }));
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ open }),
  ViewButton: ({ view, onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { view: string }) => (
    <button
      type="button"
      onClick={(event) => {
        onClick?.(event);
        open(view);
      }}
      {...props}
    />
  ),
}));
vi.mock("@/hooks/use-session-expired", () => ({ useSessionExpired: () => () => false }));

const vibrate = vi.fn(() => true);
Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });

beforeEach(() => {
  open.mockReset();
  vibrate.mockClear();
});

describe("EnterCodeScreen", () => {
  it("shows the label card, heading and form", () => {
    render(<EnterCodeScreen />);
    expect(screen.getByText("Your unique code")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Enter unique code" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Enter unique code" })).toBeInTheDocument();
  });

  it("doesn't open anything from the label card", async () => {
    render(<EnterCodeScreen />);
    await userEvent.click(screen.getByText("Your unique code"));
    expect(open).not.toHaveBeenCalled();
    expect(vibrate).not.toHaveBeenCalled();
  });
});

describe("WhereIsMyCode", () => {
  it("shows the entry screen with the sample code as a guide", () => {
    render(<WhereIsMyCode />);
    expect(screen.getByRole("textbox", { name: "Unique code" })).toHaveAttribute("placeholder", "7KQ29XLMA4");
    expect(screen.getByText("Your code is behind the label of the pack. Peel it back to find it.")).toBeInTheDocument();
  });

  it("doesn't open anything from the label card", async () => {
    render(<WhereIsMyCode />);
    expect(screen.queryByRole("button", { name: "Back to code entry" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByText("Your unique code"));
    expect(open).not.toHaveBeenCalled();
  });
});
