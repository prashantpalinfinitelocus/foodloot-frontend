import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RewardsHub } from "./rewards-hub";

const replace = vi.fn();
vi.mock("@/components/common/app-view", () => ({ useAppView: () => ({ replace }) }));
vi.mock("@/components/common/app-data", () => ({ useAppData: () => ({ winsTotal: 2 }) }));
vi.mock("./rewards-catalogue", () => ({ RewardsCatalogue: () => <p>catalogue</p> }));
vi.mock("./my-wins", () => ({ MyWins: () => <p>wins</p> }));

describe("RewardsHub", () => {
  it("switches between the Rewards and My wins tabs", async () => {
    const { rerender } = render(<RewardsHub tab="rewards" />);
    expect(screen.getByRole("tab", { name: /Rewards/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /My wins\s*2/ })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText("catalogue")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: /My wins/ }));
    expect(replace).toHaveBeenCalledWith("myWins");

    rerender(<RewardsHub tab="myWins" />);
    expect(screen.getByText("wins")).toBeInTheDocument();
  });

  describe("haptics", () => {
    afterEach(() => Reflect.deleteProperty(navigator, "vibrate"));

    it("ticks when switching to the other tab, not when tapping the open one", async () => {
      const vibrate = vi.fn(() => true);
      Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
      render(<RewardsHub tab="rewards" />);

      await userEvent.click(screen.getByRole("tab", { name: /Rewards/ }));
      expect(vibrate).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole("tab", { name: /My wins/ }));
      expect(vibrate).toHaveBeenCalledTimes(1);
    });
  });
});
