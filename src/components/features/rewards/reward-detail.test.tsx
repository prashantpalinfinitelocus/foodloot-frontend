import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { CAMPAIGN } from "@/constants/campaign";
import { HAPTICS } from "@/lib/utils/haptics";

import { RewardDetail } from "./reward-detail";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

const open = vi.fn();
const replace = vi.fn();
const back = vi.fn();
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ open, replace, back, setMissing: () => {} }),
  ViewButton: ({ view, children, className }: { view: string; children: ReactNode; className?: string }) => (
    <button type="button" className={className} onClick={() => open(view)}>
      {children}
    </button>
  ),
}));

let state: Record<string, unknown>;
vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));

const reward = {
  id: "r1",
  partnerId: "dominos",
  tier: "bite",
  title: "Flat ₹50 off",
  subtitle: "+ ₹100 Paytm cashback",
  value: 50,
  points: 600,
  minimumOrder: "₹399 before taxes",
  validTill: "2027-05-13",
  stock: "available",
};

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  open.mockReset();
  replace.mockReset();
  state = {
    rewards: [reward],
    balance: 7620,
    claimReward: vi.fn(),
    refreshReward: vi.fn(async () => {}),
    partnerById: () => ({ id: "dominos", name: "Domino's", logo: null, scene: null, food: null }),
  };
});

afterEach(() => Reflect.deleteProperty(navigator, "vibrate"));

function stubVibrate() {
  const vibrate = vi.fn(() => true);
  Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  return vibrate;
}

/** The hold takes 1.2s (Figma), longer than Testing Library's default wait. */
const HOLD_WAIT = 2500;
const hold = (name: RegExp) => fireEvent.keyDown(screen.getByRole("button", { name }), { key: "Enter" });

describe("RewardDetail", () => {
  it("shows the offer, its cost and the fine print", async () => {
    render(<RewardDetail rewardId="r1" />);
    expect(screen.getByRole("heading", { level: 1, name: "Flat ₹50 off" })).toBeInTheDocument();
    expect(screen.getByText("You’ll have 7,020 left".replace("’", "'"))).toBeInTheDocument();
    expect(screen.getByText("₹399 before taxes")).toBeInTheDocument();
    expect(screen.queryByText(/Contact Coca-Cola support/)).not.toBeInTheDocument();
  });

  it("claims on hold and opens the printed reward", async () => {
    (state.claimReward as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true, data: { id: "w1" } });
    render(<RewardDetail rewardId="r1" />);
    hold(/Hold to claim · 600 Points/);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("claim", "w1"), { timeout: HOLD_WAIT });
    const offer = { reward_id: "r1", partner_name: "Domino's", tier: "bite" };
    const reward_name = "Flat ₹50 off + ₹100 Paytm cashback";
    expect(events.all()).toEqual([
      ["reward_detail_view", { ...offer, reward_name, points_cost: 600, is_eligible: true }],
      ["reward_claim_started", { ...offer, points_cost: 600 }],
      ["reward_redeemed", { ...offer, reward_name, points_spent: 600 }],
    ]);
  });

  it("reports a claim that fails, with the reason", async () => {
    (state.claimReward as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false, code: "LIMIT_REACHED", message: "No more" });
    render(<RewardDetail rewardId="r1" />);
    hold(/Hold to claim · 600 Points/);
    await waitFor(() => expect(events.named("reward_claim_failed")).toHaveLength(1), { timeout: HOLD_WAIT });
    expect(events.named("reward_claim_failed")).toEqual([
      { reward_id: "r1", partner_name: "Domino's", failure_reason: "limit_reached" },
    ]);
    expect(events.named("reward_redeemed")).toEqual([]);
  });

  it("explains a sold-out claim in a sheet and shows other errors inline", async () => {
    const claimReward = state.claimReward as ReturnType<typeof vi.fn>;
    claimReward.mockResolvedValueOnce({ ok: false, code: "SOLD_OUT", message: "" });
    render(<RewardDetail rewardId="r1" />);
    hold(/Hold to claim/);
    expect(await screen.findByRole("heading", { name: "Couldn't claim this one" }, { timeout: HOLD_WAIT })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "See other rewards" }));
    expect(open).toHaveBeenCalledWith("rewards");

    claimReward.mockResolvedValueOnce({ ok: false, code: "SERVICE_ERROR", message: "Try again." });
    hold(/Hold to claim/);
    expect(await screen.findByText("Try again.", undefined, { timeout: HOLD_WAIT })).toBeInTheDocument();
  });

  it("points to My wins when a claim's outcome is unknown, and not for a known refusal (B5-03)", async () => {
    const claimReward = state.claimReward as ReturnType<typeof vi.fn>;
    claimReward.mockResolvedValueOnce({ ok: false, code: "SERVICE_ERROR", message: "We couldn't confirm your claim." });
    render(<RewardDetail rewardId="r1" />);
    hold(/Hold to claim/);
    await userEvent.click(await screen.findByRole("button", { name: "Check My wins" }, { timeout: HOLD_WAIT }));
    expect(open).toHaveBeenCalledWith("myWins");
    // The hold button is back, so the claim can be retried.
    expect(screen.getByRole("button", { name: /Hold to claim/ })).toBeEnabled();

    claimReward.mockResolvedValueOnce({ ok: false, code: "UNAVAILABLE", message: "Not available." });
    hold(/Hold to claim/);
    expect(await screen.findByText("Not available.", undefined, { timeout: HOLD_WAIT })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check My wins" })).toBeNull();
  });

  it("blocks claiming when short of Points or sold out", () => {
    state.balance = 100;
    const { rerender } = render(<RewardDetail rewardId="r1" />);
    expect(screen.getByRole("button", { name: "Need 500 more Points" })).toBeDisabled();

    state.rewards = [{ ...reward, stock: "soldOut" }];
    rerender(<RewardDetail rewardId="r1" />);
    expect(screen.getByRole("button", { name: "Sold out right now" })).toBeDisabled();
  });

  it("looks the reward up first, then offers a way back when it is missing", async () => {
    render(<RewardDetail rewardId="nope" />);
    expect(screen.getByRole("status")).toHaveTextContent("Finding the reward");
    await userEvent.click(await screen.findByRole("button", { name: "Browse rewards" }));
    expect(open).toHaveBeenCalledWith("rewards");
  });

  it("goes back to Rewards from the desktop back link", async () => {
    render(<RewardDetail rewardId="r1" />);
    await userEvent.click(screen.getByRole("button", { name: "Back to Rewards" }));
    expect(back).toHaveBeenCalledWith("rewards");
  });

  it("confirms a completed hold with a success haptic and a failed claim with an error one", async () => {
    const vibrate = stubVibrate();
    const claimReward = state.claimReward as ReturnType<typeof vi.fn>;
    claimReward.mockResolvedValueOnce({ ok: false, code: "SERVICE_ERROR", message: "Try again." });
    render(<RewardDetail rewardId="r1" />);

    hold(/Hold to claim/);
    expect(await screen.findByText("Try again.", undefined, { timeout: HOLD_WAIT })).toBeInTheDocument();
    expect(vibrate).toHaveBeenNthCalledWith(1, [...HAPTICS.success]);
    expect(vibrate).toHaveBeenNthCalledWith(2, [...HAPTICS.error]);
  });
});

describe("RewardDetail terms and minimum order", () => {
  it("opens the reward's own terms from the T&C line, with the site T&Cs linked below", async () => {
    state.rewards = [{ ...reward, terms: "Valid once per user.\nNot with other offers." }];
    render(<RewardDetail rewardId="r1" />);
    await userEvent.click(screen.getByRole("button", { name: /See T&C for the full terms/ }));
    expect(screen.getByText(/Valid once per user/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Read the full T&Cs/ })).toHaveAttribute("href", CAMPAIGN.legal.termsUrl);
    expect(screen.queryByText(/Contact Coca-Cola support/)).not.toBeInTheDocument();
  });

  it("links straight to the site T&Cs when the reward has no terms of its own", () => {
    state.rewards = [{ ...reward, terms: undefined }];
    render(<RewardDetail rewardId="r1" />);
    expect(screen.getByRole("link", { name: /See T&C for the full terms/ })).toHaveAttribute("href", CAMPAIGN.legal.termsUrl);
  });

  it("has no empty Minimum order row when it isn't set", () => {
    state.rewards = [{ ...reward, minimumOrder: "", terms: undefined }];
    render(<RewardDetail rewardId="r1" />);
    expect(screen.queryByText("Minimum order")).not.toBeInTheDocument();
    expect(screen.getByText("Valid till")).toBeInTheDocument();
  });
});
