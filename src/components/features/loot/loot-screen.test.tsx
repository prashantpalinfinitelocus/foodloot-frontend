import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ButtonHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HAPTICS } from "@/lib/utils/haptics";

import { LootScreen } from "./loot-screen";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

const open = vi.fn();
const replace = vi.fn();
const claimLoot = vi.fn();
const back = vi.fn();
const vibrate = vi.fn(() => true);

const partner = (id: string, name: string) => ({ id, name, brandColor: "", redeemUrl: "", logo: null, scene: null, food: null });
const partners = [partner("dominos", "Domino's"), partner("mcdonalds", "McDonald's"), partner("wowMomo", "Wow! Momo")];

let state: Record<string, unknown>;

vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ open, replace, back }),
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

afterEach(() => Reflect.deleteProperty(navigator, "vibrate"));

beforeEach(() => {
  vibrate.mockClear();
  Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  back.mockReset();
  open.mockReset();
  replace.mockReset();
  claimLoot.mockReset();
  state = {
    balance: 7620,
    lootUnlocked: false,
    lootClaim: null,
    transactions: [],
    config: null,
    loot: { unlocked: false, alreadyClaimed: false, threshold: 54840, valueInr: 9999, partners: [], options: [] },
    rewards: [{ id: "r1", tier: "loot", partnerId: "dominos", validTill: "2027-05-13", points: 54840 }],
    campaign: { validTill: "2027-06-30" },
    partners,
    partnerById: (id: string) => partners.find((item) => item.id === id),
    claimLoot,
  };
});

describe("LootScreen overview", () => {
  it("shows the locked Loot without a partner picker", async () => {
    render(<LootScreen />);

    expect(screen.getByRole("heading", { level: 1, name: "₹9,999" })).toBeInTheDocument();
    expect(screen.getByText("Locked for now")).toBeInTheDocument();
    expect(screen.getByText("Unlocks at 54,840 Points · 47,220 to go")).toBeInTheDocument();
    expect(screen.queryByText("Pick your partner")).not.toBeInTheDocument();
    expect(screen.getByText("3 rewards of ₹3,333 from that partner")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Get more Points" }));
    expect(open).toHaveBeenCalledWith("enterCode");
  });

  it("lets an unlocked user pick a partner and claim", async () => {
    state.lootUnlocked = true;
    claimLoot.mockResolvedValue({ ok: true, data: { rewards: [{ pointsPaid: 54840 }, { pointsPaid: 0 }] } });
    render(<LootScreen />);

    const radios = screen.getAllByRole("radio");
    expect(radios.map((radio) => (radio as HTMLInputElement).value)).toEqual(["mcdonalds", "dominos", "wowMomo"]);
    expect(screen.getByRole("radio", { name: "Domino's" })).toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: "Wow! Momo" }));
    await userEvent.click(screen.getByRole("button", { name: "Claim your Loot" }));

    expect(claimLoot).toHaveBeenCalledWith("wowMomo");
    expect(replace).toHaveBeenCalledWith("lootClaimed");
    expect(vibrate).toHaveBeenCalledWith(HAPTICS.celebrate);
    expect(events.named("bumper_claim_result")).toEqual([
      { partner_name: "Wow! Momo", result: "success", voucher_count: 2, points_spent: 54840 },
    ]);
  });

  it("shows why a claim failed", async () => {
    state.lootUnlocked = true;
    claimLoot.mockResolvedValue({ ok: false, code: "SERVICE_ERROR", message: "Try again in a moment." });
    render(<LootScreen />);

    await userEvent.click(screen.getByRole("button", { name: "Claim your Loot" }));
    expect(await screen.findByText("Try again in a moment.")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    expect(vibrate).toHaveBeenCalledWith(HAPTICS.error);
    expect(vibrate).not.toHaveBeenCalledWith(HAPTICS.celebrate);
  });

  it("shows the claimed Loot (Figma 15) instead of the locked layout once it is claimed", () => {
    state.lootUnlocked = true;
    state.lootClaim = { partnerId: "mcdonalds", total: 9999, rewards: [], validTill: "2027-05-13" };
    render(<LootScreen />);

    expect(screen.getByRole("heading", { level: 1, name: "₹9,999 of McDonald's" })).toBeInTheDocument();
    expect(screen.queryByText("Locked for now")).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith("lootClaimed");
  });
});

describe("LootScreen for one partner", () => {
  it("shows the cost and how many Points are missing", () => {
    render(<LootScreen initialPartner="dominos" />);

    expect(screen.getByRole("heading", { level: 1, name: "₹9,999 of Domino's" })).toBeInTheDocument();
    expect(screen.getByText("3 rewards of ₹3,333")).toBeInTheDocument();
    expect(screen.getByText("54,840 Points")).toBeInTheDocument();
    expect(screen.getByText("You have 7,620")).toBeInTheDocument();
    expect(screen.getByText("13 May '27")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Need 47,220 more Points" })).toBeDisabled();
  });

  it("offers hold-to-claim once unlocked", () => {
    state.balance = 60000;
    state.lootUnlocked = true;
    render(<LootScreen initialPartner="dominos" />);

    expect(screen.getByText("You'll have 5,160 left")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hold to claim · 54,840 Points" })).toBeEnabled();
  });

  it("links back to Rewards, the terms and support (desktop)", async () => {
    render(<LootScreen initialPartner="dominos" />);

    expect(screen.getByRole("link", { name: "See T&C for the full terms (opens in a new tab)" })).toHaveAttribute(
      "href",
      "/terms-and-conditions",
    );
    await userEvent.click(screen.getByRole("button", { name: /Contact Coca-Cola support/ }));
    expect(open).toHaveBeenCalledWith("help");
    await userEvent.click(screen.getByRole("button", { name: "Back to Rewards" }));
    expect(back).toHaveBeenCalledWith("rewards");
  });

  it("falls back to the overview for a partner without a Loot", () => {
    state.loot = { ...(state.loot as object), partners: ["dominos"], options: [{ partnerId: "dominos", count: 10, faceValueInr: 1000, validTill: "" }] };
    render(<LootScreen initialPartner="wowMomo" />);

    expect(screen.getByRole("heading", { level: 1, name: "₹9,999" })).toBeInTheDocument();
  });

  it("says when the Loot was already claimed elsewhere", () => {
    state.lootUnlocked = true;
    state.loot = { ...(state.loot as object), alreadyClaimed: true };
    render(<LootScreen initialPartner="dominos" />);

    expect(screen.getByRole("button", { name: "Loot already claimed" })).toBeDisabled();
  });
});

describe("LootScreen with admin-defined Loot options", () => {
  const burger = { partnerId: "qa-burger", partnerInfo: { name: "QA Burger Barn", logo: "https://x.com/b.png" }, imageUrl: "https://x.com/b.jpg", count: 3, faceValueInr: 3333, validTill: "2027-06-01" };

  beforeEach(() => {
    state.lootUnlocked = true;
    state.loot = { unlocked: true, alreadyClaimed: false, threshold: 54840, valueInr: 9999, partners: ["qa-burger"], options: [burger] };
    state.partnerById = (id: string) =>
      id === "qa-burger" ? { ...partner("qa-burger", "QA Burger Barn"), logo: { src: "https://x.com/b.png", width: 110, height: 110 }, logoRemote: true } : partners.find((item) => item.id === id);
  });

  it("lists only the backend options, preselects the first and shows count x value", async () => {
    claimLoot.mockResolvedValue({ ok: true, data: { rewards: [{ pointsPaid: 54840 }, { pointsPaid: 0 }] } });
    render(<LootScreen />);
    expect(screen.getAllByRole("radio").map((radio) => (radio as HTMLInputElement).value)).toEqual(["qa-burger"]);
    expect(screen.getByRole("radio", { name: "QA Burger Barn" })).toBeChecked();
    expect(screen.getByText("3 rewards of ₹3,333 from that partner")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Claim your Loot" }));
    expect(claimLoot).toHaveBeenCalledWith("qa-burger");
  });

  it("never preselects a partner the Loot does not offer", () => {
    state.loot = { ...(state.loot as object), partners: [], options: [{ ...burger, partnerId: "wowMomo" }] };
    render(<LootScreen />);
    expect(screen.getByRole("radio", { name: "Wow! Momo" })).toBeChecked();
    expect(screen.queryByRole("radio", { name: "Domino's" })).not.toBeInTheDocument();
  });

  it("opens the partner screen for an admin-created partner with its own count and value", () => {
    render(<LootScreen initialPartner="qa-burger" />);
    expect(screen.getByText("3 rewards of ₹3,333")).toBeInTheDocument();
    expect(screen.getByText(/of QA Burger Barn/)).toBeInTheDocument();
  });
});
