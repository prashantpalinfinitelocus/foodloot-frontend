import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ButtonHTMLAttributes } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { HomeScreen, glassLevel } from "./home-screen";

const open = vi.fn();
const replace = vi.fn();
let state: Record<string, unknown>;

vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));
let glass: { src: string; width: number; height: number } | null;
vi.mock("@/components/common/assets-provider", () => ({
  useAssets: () => ({ bottle: null, home: { heroBanner: null, lootGlass: glass } }),
}));
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ replace }),
  ViewButton: ({ view, viewId, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { view: string; viewId?: string }) => (
    <button type="button" onClick={() => open(view, viewId)} {...props} />
  ),
}));

const brand = (id: string, name: string, offerCount: number) => ({ id, name, offerCount, logo: null });

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  replace.mockReset();
  glass = { src: "/loot-glass.png", width: 376, height: 564 };
  open.mockReset();
  state = {
    balance: 0,
    lootUnlocked: false,
    lootClaim: null,
    pourPending: false,
    clearPour: vi.fn(),
    loot: { unlocked: false, alreadyClaimed: false, threshold: 54840, valueInr: 9999, partners: [], options: [] },
    homePartners: [brand("mcdonalds", "McDonald's", 4), brand("dominos", "Domino's", 6), brand("wowMomo", "Wow! Momo", 1)],
  };
});

describe("HomeScreen", () => {
  it("shows the Loot up for grabs and sends a new user to how to participate", async () => {
    render(<HomeScreen />);

    expect(screen.getByText("Up for grabs")).toBeInTheDocument();
    expect(screen.getByText("₹9,999*")).toBeInTheDocument();
    expect(screen.getByText("Collect Points to reach your goal")).toBeInTheDocument();
    expect(screen.getByText("*Voucher worth")).toHaveTextContent("*Voucher worth ₹9,999 could be yours");
    expect(screen.getByText("₹9,999 could be yours")).toBeInTheDocument();
    expect(screen.queryByTestId("cola-pour")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "How to participate" }));
    expect(open).toHaveBeenCalledWith("howToParticipate", undefined);
  });

  it("doesn't pour until the glass image is in the media library", () => {
    state.balance = 7620;
    glass = null;
    render(<HomeScreen />);
    expect(screen.queryByTestId("cola-pour")).not.toBeInTheDocument();
  });

  it("offers Redeem and fills the glass once there are Points", async () => {
    state.balance = 7620;
    render(<HomeScreen />);

    expect(screen.getByTestId("cola-pour")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Redeem" }));
    expect(open).toHaveBeenCalledWith("rewards", undefined);
  });

  it("pours the cola once after a code added Points, and shows the glass filled on any other visit", () => {
    const clearPour = vi.fn();
    Object.assign(state, { balance: 7620, pourPending: true, clearPour });
    const { unmount } = render(<HomeScreen />);
    expect(screen.getByTestId("cola-pour").querySelector(".animate-pour-fill")).not.toBeNull();
    expect(clearPour).toHaveBeenCalledOnce();
    unmount();

    state.pourPending = false;
    render(<HomeScreen />);
    expect(screen.getByTestId("cola-pour").querySelector(".animate-pour-fill")).toBeNull();
    expect(clearPour).toHaveBeenCalledOnce();
  });

  it("offers to claim an unlocked Loot", async () => {
    state.balance = 54840;
    state.lootUnlocked = true;
    render(<HomeScreen />);

    expect(screen.getByText("It's yours")).toBeInTheDocument();
    expect(screen.getByText("Unlocked")).toBeInTheDocument();
    expect(screen.getByText("*Voucher worth")).toHaveTextContent(/^\*Voucher worth ₹9,999$/);
    expect(screen.getByText("₹9,999")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Claim your Loot" }));
    expect(open).toHaveBeenCalledWith("loot", undefined);
  });

  it("goes back to Redeem once the Loot is claimed", () => {
    state.lootUnlocked = true;
    state.balance = 100;
    state.lootClaim = { partnerId: "dominos" };
    render(<HomeScreen />);
    expect(screen.getByRole("button", { name: "Redeem" })).toBeInTheDocument();
  });

  it("opens the Loot from the card", async () => {
    render(<HomeScreen />);
    await userEvent.click(screen.getByRole("button", { name: "See the ₹9,999 Loot" }));
    expect(open).toHaveBeenCalledWith("loot", undefined);
  });

  it("lists partner brands with their offer counts and opens their rewards", async () => {
    render(<HomeScreen />);

    expect(screen.getByText("4 offers")).toBeInTheDocument();
    expect(screen.getByText("1 offer")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Domino's/ }));
    expect(open).toHaveBeenCalledWith("rewards", "dominos");
  });

  it("raises the daily limit sheet over Home and clears it with Got it (Figma E4)", async () => {
    render(<HomeScreen notice="daily-limit" />);
    expect(screen.getByRole("heading", { name: "Oops! You've hit today's limit" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Got it" }));
    expect(replace).toHaveBeenCalledWith("home");
  });

  it("shows no sheet on a plain visit", () => {
    render(<HomeScreen />);
    expect(screen.queryByRole("heading", { name: /today's limit/ })).not.toBeInTheDocument();
  });

  it("hides the brand row when there are no partners", () => {
    state.homePartners = [];
    render(<HomeScreen />);
    expect(screen.queryByRole("heading", { name: /favourite restaurants/ })).not.toBeInTheDocument();
  });
});

describe("glassLevel", () => {
  it("is empty without Points and rises in step with the share of the goal", () => {
    expect(glassLevel(0, 54840, false)).toBe(0);
    expect(glassLevel(100, 0, false)).toBe(0);
    const quarter = glassLevel(54840 / 4, 54840, false);
    const half = glassLevel(54840 / 2, 54840, false);
    expect(half).toBeCloseTo(quarter * 2);
    expect(glassLevel(54840 * 0.75, 54840, false)).toBeCloseTo(quarter * 3);
  });

  it("still shows some cola after a first code, and stays short of full until unlocked", () => {
    expect(glassLevel(10, 54840, false)).toBeGreaterThan(0);
    expect(glassLevel(54000, 54840, false)).toBeLessThan(glassLevel(54840, 54840, true));
  });

  it("is fullest once unlocked", () => {
    expect(glassLevel(0, 54840, true)).toBe(0.7);
  });
});
