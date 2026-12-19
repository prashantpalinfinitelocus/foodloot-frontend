import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CAMPAIGN } from "@/constants/campaign";
import { HAPTICS } from "@/lib/utils/haptics";

import { WinDetail } from "./win-detail";

const back = vi.fn();
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ back, setMissing: () => {} }),
  ViewButton: ({ children }: { children: ReactNode }) => <button type="button">{children}</button>,
}));
vi.mock("@/components/common/assets-provider", () => ({ useAssets: () => ({}) }));
vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({
    wins: [
      {
        id: "w1",
        rewardId: "r1",
        partnerId: "dominos",
        tier: "bite",
        title: "Flat ₹150 off",
        subtitle: "any medium pizza",
        code: "DOQ7-4K8P",
        ref: "FL-RD-22104",
        pointsPaid: 900,
        validFrom: "2026-11-13",
        validTill: "2027-05-13",
        terms: "Valid once per user.",
      },
    ],
    partnerById: () => ({ id: "dominos", name: "Domino's", redeemUrl: "https://example.com", logo: null, scene: null, food: null }),
  }),
}));

describe("WinDetail", () => {
  it("shows the code, its validity and the redeem actions", () => {
    render(<WinDetail winId="w1" />);
    expect(screen.getByText("Bite · Domino's")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "₹150 off any medium pizza" })).toBeInTheDocument();
    expect(screen.getByText("DOQ7-4K8P")).toBeInTheDocument();
    expect(screen.getByText(/Ref FL-RD-22104/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy code" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Redeem now/ })).toHaveAttribute("href", "https://example.com");
  });

  it("has Figma's single T&C line, without the reward's own terms or a support line", () => {
    render(<WinDetail winId="w1" />);
    expect(screen.getByRole("link", { name: /T&C apply/ })).toHaveAttribute("href", CAMPAIGN.legal.termsUrl);
    expect(screen.queryByText("Terms for this reward")).not.toBeInTheDocument();
    expect(screen.queryByText(/Valid once per user/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Contact Coca-Cola support/)).not.toBeInTheDocument();
  });

  it("has no How to use block (Figma D-13 stops at the buttons)", () => {
    render(<WinDetail winId="w1" />);
    expect(screen.queryByText("How to use")).not.toBeInTheDocument();
  });

  it("goes back from the desktop band's arrow", async () => {
    render(<WinDetail winId="w1" />);
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(back).toHaveBeenCalledWith("myWins");
  });

  describe("copying the code", () => {
    afterEach(() => Reflect.deleteProperty(navigator, "vibrate"));

    it("copies it with a light tap", async () => {
      const vibrate = vi.fn(() => true);
      Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
      const user = userEvent.setup();
      render(<WinDetail winId="w1" />);

      await user.click(screen.getByRole("button", { name: "Copy code" }));

      expect(await navigator.clipboard.readText()).toBe("DOQ7-4K8P");
      // A toast confirms the copy; the button keeps its label.
      expect(await screen.findByText("Code copied")).toBeInTheDocument();
      expect(vibrate).toHaveBeenCalledWith(HAPTICS.tap);
      expect(screen.getByRole("button", { name: "Copy code" })).toBeInTheDocument();
    });

    it("tells the user to long-press when the clipboard refuses", async () => {
      const user = userEvent.setup();
      render(<WinDetail winId="w1" />);
      vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("denied"));

      await user.click(screen.getByRole("button", { name: "Copy code" }));

      expect(await screen.findByText("Couldn't copy – long-press to copy")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Copy code" })).toBeInTheDocument();
    });
  });

  it("says the win wasn't found, with the way to My wins and back", () => {
    render(<WinDetail winId="nope" />);
    expect(screen.getByRole("heading", { name: "Win not found" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "See my wins" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go back" })).toBeInTheDocument();
  });
});
