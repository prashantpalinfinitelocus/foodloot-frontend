import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ButtonHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HowToParticipate } from "./how-to-participate";

const open = vi.fn();
vi.mock("@/components/common/assets-provider", () => ({ useAssets: () => ({ logo: null }) }));
vi.mock("@/components/common/app-view", () => ({
  ViewButton: ({ view, onClick, cta: _cta, ctaPartner: _ctaPartner, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { view: string; cta?: string; ctaPartner?: string }) => (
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

beforeEach(() => open.mockReset());

describe("HowToParticipate", () => {
  it("lists the four steps with the sample label on the first", () => {
    render(<HowToParticipate />);
    const steps = within(screen.getByRole("region", { name: "Steps" }));
    const items = screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
    expect(items).toEqual([
      "Step 1: Buy a Coca-Cola promo pack",
      "Step 2: Enter the unique code",
      "Step 3: Win Points",
      "Step 4: Redeem food rewards",
    ]);
    expect(steps.getByText("Peel the label to find your unique code.")).toBeInTheDocument();
    expect(screen.getByText("Behind the label")).toBeInTheDocument();
    expect(screen.getByText("7KQ2 9XLM A4")).toBeInTheDocument();
  });

  it("titles the page for desktop, where the header no longer does", () => {
    render(<HowToParticipate />);
    expect(screen.getByRole("heading", { level: 1, name: "How to participate" })).toBeInTheDocument();
    expect(screen.getByText(/in four steps\./)).toBeInTheDocument();
  });

  it("shows the four reward tiers, each with its icon", () => {
    render(<HowToParticipate />);
    const tiers = within(screen.getByRole("region", { name: "Reward tiers" }));
    const items = tiers.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Treat", "Bite", "Feast", "Loot"]);
    expect(items.every((item) => item.querySelector("svg"))).toBe(true);
  });

  it("goes to code entry", async () => {
    render(<HowToParticipate />);
    await userEvent.click(screen.getByRole("button", { name: "Enter unique code" }));
    expect(open).toHaveBeenCalledWith("enterCode");
  });

  it("can hide the call to action", () => {
    render(<HowToParticipate hideActions />);
    expect(screen.queryByRole("button", { name: "Enter unique code" })).not.toBeInTheDocument();
  });
});
