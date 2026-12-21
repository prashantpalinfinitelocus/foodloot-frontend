import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ButtonHTMLAttributes } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WalletScreen, claimedEntries, partnerForEntry } from "./wallet-screen";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

const open = vi.fn();
let state: Record<string, unknown>;

vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ open }),
  ViewButton: ({ view, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { view: string }) => (
    <button type="button" onClick={() => open(view)} {...props} />
  ),
}));
vi.mock("@/components/common/brand/bottle-cap", () => ({ BottleCap: () => null }));

const partner = (id: string, name: string) => ({ id, name, logo: null });
const partners = [partner("dominos", "Domino's"), partner("mcdonalds", "McDonald's")];

const tx = (id: string, kind: "earned" | "spent", title: string, points: number, at: string) => ({
  id,
  kind,
  title,
  detail: "Ref X",
  points,
  at,
});

beforeEach(() => {
  open.mockReset();
  state = {
    balance: 7620,
    campaign: { validTill: "2027-12-31" },
    rewards: [],
    loot: { threshold: 54840, valueInr: 9999 },
    lootUnlocked: false,
    lootClaim: null,
    partners,
    partnerById: (id: string) => partners.find((item) => item.id === id),
    transactions: [
      tx("1", "earned", "Code entered", 900, "2026-11-12T10:00:00Z"),
      tx("2", "spent", "McDonald’s · ₹100 off", -600, "2026-11-10T10:00:00Z"),
      tx("3", "spent", "Domino's · ₹150 off", -900, "2026-11-11T10:00:00Z"),
    ],
  };
});

describe("WalletScreen", () => {
  it("ticks when switching between Progress and Claimed, but not when re-picking the open tab", async () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    render(<WalletScreen />);

    await userEvent.click(screen.getByRole("button", { name: "Progress" }));
    expect(vibrate).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Claimed" }));
    expect(vibrate).toHaveBeenCalledWith(10);
    expect(events.all()).toEqual([
      ["wallet_view", { tab: "progress", points_balance: 7620, current_tier: "feast" }],
      ["wallet_view", { tab: "claimed", points_balance: 7620, current_tier: "feast" }],
    ]);
    Reflect.deleteProperty(navigator, "vibrate");
  });

  it("rolls the points up on Progress and shows the balance at once on Claimed", async () => {
    const { container } = render(<WalletScreen />);
    // Second drum shows the "7" of 07,620; each digit face is 3.5rem tall.
    const drum = () => container.querySelectorAll<HTMLElement>("span.absolute.inset-x-0.top-0")[1];
    await waitFor(() => expect(drum()?.style.transform).toBe("translateY(-24.5rem)"));

    await userEvent.click(screen.getByRole("button", { name: "Claimed" }));
    expect(drum()?.style.transform).toBe("translateY(-24.5rem)");
    await userEvent.click(screen.getByRole("button", { name: "Progress" }));
    expect(drum()?.style.transform).toBe("translateY(-0rem)");
    await waitFor(() => expect(drum()?.style.transform).toBe("translateY(-24.5rem)"));
  });

  it("does not show the campaign's validity under the balance", () => {
    render(<WalletScreen />);
    expect(screen.queryByText(/valid till/i)).not.toBeInTheDocument();
  });

  it("opens on the progress path with the balance", () => {
    render(<WalletScreen />);

    expect(screen.getByRole("heading", { level: 1, name: "My wallet" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "7,620 Points" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Progress" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("list", { name: "Your path to the Loot" })).toBeInTheDocument();
  });

  it("lists claimed rewards, newest first", async () => {
    render(<WalletScreen />);
    await userEvent.click(screen.getByRole("button", { name: "Claimed" }));

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Domino's · ₹150 off");
    expect(rows[0]).toHaveTextContent("claimed · 11 Nov");
    expect(rows[0]).toHaveTextContent("−900");
    expect(screen.queryByText("Code entered")).not.toBeInTheDocument();
  });

  it("brings the claimed rows in from the top down", async () => {
    render(<WalletScreen />);
    await userEvent.click(screen.getByRole("button", { name: "Claimed" }));

    const rows = screen.getAllByRole("listitem");
    expect(rows.every((row) => row.classList.contains("animate-wallet-drop"))).toBe(true);
    const delays = rows.map((row) => parseInt(row.style.animationDelay, 10));
    expect(delays[0]).toBe(0);
    expect(delays[1]).toBeGreaterThan(0);
  });

  it("starts the other tab from its top, since the tabs stay in reach while the list scrolls", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<WalletScreen />);
    await userEvent.click(screen.getByRole("button", { name: "Progress" }));
    expect(scrollTo).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Claimed" }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    scrollTo.mockRestore();
  });

  it("titles a claimed line Partner · Offer from the win its reference ties to, and keeps the balance on the drums", async () => {
    state.wins = [{ id: "w1", ref: "REF-9", partnerId: "mcdonalds", title: "₹100 off" }];
    state.transactions = [{ ...tx("9", "spent", "Reward claimed", -600, "2026-11-10T10:00:00Z"), reference: "REF-9" }];
    const { container } = render(<WalletScreen />);
    await userEvent.click(screen.getByRole("button", { name: "Claimed" }));

    expect(screen.getByText("McDonald's · ₹100 off")).toBeInTheDocument();
    // Claimed tab: the drums sit on the balance at once instead of rolling up from 00000.
    const strips = [...container.querySelectorAll<HTMLElement>("p span[aria-hidden] > span > span.absolute")];
    expect(strips.map((strip) => strip.style.transform)).toContain("translateY(-" + 7 * 3.5 + "rem)");
  });

  it("invites a user with nothing claimed to the rewards", async () => {
    state.transactions = [];
    render(<WalletScreen />);
    await userEvent.click(screen.getByRole("button", { name: "Claimed" }));

    expect(screen.getByText("Nothing claimed yet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "See rewards" }));
    expect(open).toHaveBeenCalledWith("rewards");
  });
});

describe("helpers", () => {
  it("keeps only spent entries", () => {
    expect(claimedEntries(state.transactions as never).map((item) => item.id)).toEqual(["3", "2"]);
  });

  it("matches a partner by the start of the title, ignoring apostrophe style", () => {
    expect(partnerForEntry("McDonald’s · ₹100 off", partners as never)?.id).toBe("mcdonalds");
    expect(partnerForEntry("Loot claim", partners as never)).toBeUndefined();
  });
});
