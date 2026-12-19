import type { ButtonHTMLAttributes } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { HAPTICS } from "@/lib/utils/haptics";

import { ClaimScreen } from "./claim-screen";

const open = vi.fn();
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ open, back: vi.fn(), setMissing: () => {} }),
  ViewButton: ({ view, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { view: string }) => (
    <button type="button" onClick={() => open(view)} {...props} />
  ),
}));
vi.mock("@/components/common/assets-provider", () => ({ useAssets: () => ({}) }));

let state: Record<string, unknown>;
vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

const vibrate = vi.fn(() => true);

afterEach(() => Reflect.deleteProperty(navigator, "vibrate"));

beforeEach(() => {
  vibrate.mockClear();
  Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  open.mockReset();
  state = {
    wins: [
      {
        id: "w1",
        rewardId: "r1",
        partnerId: "dominos",
        tier: "bite",
        title: "Flat ₹50 off",
        subtitle: "+ ₹100 Paytm cashback",
        code: "DOQ7-4K8P",
        ref: "",
        pointsPaid: 600,
        validFrom: "",
        validTill: "2027-02-11",
      },
    ],
    alertsPrompted: false,
    setAlertsPrompted: vi.fn(),
    partnerById: () => ({ id: "dominos", name: "Domino's", redeemUrl: "https://example.com", logo: null, scene: null, food: null }),
  };
});

describe("ClaimScreen", () => {
  it("prints the reward, then offers the code actions and the alerts nudge", async () => {
    render(<ClaimScreen winId="w1" />);
    expect(screen.getByRole("heading", { level: 1, name: "Printing your reward" })).toBeInTheDocument();
    expect(vibrate).not.toHaveBeenCalled();
    expect(screen.getByText("Printing")).toBeInTheDocument();

    const ticket = screen.getByRole("article");
    // React listens for the prefixed event when jsdom lacks AnimationEvent.
    act(() => {
      fireEvent.animationEnd(ticket);
      ticket.dispatchEvent(new Event("webkitAnimationEnd", { bubbles: true }));
    });
    expect(screen.getByRole("heading", { level: 1, name: "It's all yours" })).toBeInTheDocument();
    // DONE is a real button that leaves the claim screen for My wins.
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(open).toHaveBeenCalledWith("myWins");
    // The printed reward lands with a success haptic.
    expect(vibrate).toHaveBeenCalledWith(HAPTICS.success);
    expect(screen.getByText(/Paid/)).toHaveTextContent("600 Points");

    expect(await screen.findByRole("heading", { name: "Want a nudge?" }, { timeout: 2000 })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(state.setAlertsPrompted).toHaveBeenCalled();

    // Figma 11: just the two code actions under the ticket.
    expect(screen.getByRole("button", { name: /Copy code/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Redeem now/i })).toBeInTheDocument();
  });

  it("says the win wasn't found and links to My wins when the win is missing", async () => {
    render(<ClaimScreen winId="nope" />);
    expect(screen.getByRole("heading", { name: "Win not found" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "See my wins" }));
    expect(open).toHaveBeenCalledWith("myWins");
  });
});
