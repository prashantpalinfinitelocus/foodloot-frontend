import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ButtonHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HAPTICS } from "@/lib/utils/haptics";

import { LootClaimedScreen, couponValues } from "./loot-claimed-screen";

const open = vi.fn();
let state: Record<string, unknown>;

vi.mock("@/components/common/assets-provider", () => ({ useAssets: () => ({ bottle: null }) }));
vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));
vi.mock("@/components/common/app-view", () => ({
  ViewButton: ({ view, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { view: string }) => (
    <button type="button" onClick={() => open(view)} {...props} />
  ),
}));

const win = (id: string, code: string, title = "₹5,000 off") => ({ id, code, title, tier: "loot", partnerId: "dominos" });

beforeEach(() => {
  open.mockReset();
  state = {
    lootClaim: { partnerId: "dominos", total: 9999, validTill: "2027-05-13", rewards: [win("a", "DOQ7-4K8P"), win("b", "DMX2-9PLA")] },
    partnerById: () => ({ id: "dominos", name: "Domino's" }),
  };
});

describe("LootClaimedScreen", () => {
  it("lists every Loot code with its value", () => {
    render(<LootClaimedScreen />);

    expect(screen.getByRole("heading", { level: 1, name: "₹9,999 of Domino's" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2 Rewards" })).toBeInTheDocument();
    expect(screen.getByText("Total ₹9,999")).toBeInTheDocument();
    expect(screen.getByText("₹5,000")).toBeInTheDocument();
    expect(screen.getByText("₹4,999")).toBeInTheDocument();
    expect(screen.getByText("DMX2-9PLA")).toBeInTheDocument();
    expect(screen.getByText("Valid till 13 May '27 · one reward per order")).toBeInTheDocument();
  });

  describe("copying", () => {
    afterEach(() => Reflect.deleteProperty(navigator, "vibrate"));

    it("copies a code and confirms it with a light tap", async () => {
      const vibrate = vi.fn(() => true);
      Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
      const user = userEvent.setup();
      render(<LootClaimedScreen />);

      await user.click(screen.getByRole("button", { name: "Copy code DOQ7-4K8P" }));

      expect(await navigator.clipboard.readText()).toBe("DOQ7-4K8P");
      expect(await screen.findByText("Code copied")).toBeInTheDocument();
      expect(vibrate).toHaveBeenCalledWith(HAPTICS.tap);
    });
  });

  it("has Redeem now under the list, opening the Loot partner's order page, instead of See my wins", () => {
    const partnerById = vi.fn(() => ({ id: "dominos", name: "Domino's", redeemUrl: "https://order.example/dominos" }));
    state.partnerById = partnerById;
    render(<LootClaimedScreen />);

    const link = screen.getByRole("link", { name: /Redeem now/ });
    expect(link).toHaveAttribute("href", "https://order.example/dominos");
    expect(link).toHaveAttribute("target", "_blank");
    expect(partnerById).toHaveBeenCalledWith("dominos");
    expect(screen.queryByRole("button", { name: "See my wins" })).not.toBeInTheDocument();
  });

  it("keeps Redeem now greyed out when the partner has no order link", () => {
    render(<LootClaimedScreen />);

    expect(screen.queryByRole("link", { name: /Redeem now/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Redeem now" })).toBeDisabled();
  });

  it("shares the total across the codes when every title repeats the total", () => {
    state.lootClaim = {
      partnerId: "wowmomo", total: 9999, validTill: "2027-06-09",
      rewards: [win("a", "FTW05021", "₹9,999 of Wow! Momo"), win("b", "FTW05004", "₹9,999 of Wow! Momo"), win("c", "FTW05006", "₹9,999 of Wow! Momo")],
    };
    render(<LootClaimedScreen />);

    expect(screen.getAllByText("₹3,333")).toHaveLength(3);
    expect(screen.queryByText("₹9,999", { selector: "span" })).not.toBeInTheDocument();
  });

  it("shows a one-reward Loot as the code card with Copy code and Redeem now (Figma 15b)", () => {
    state.lootClaim = { partnerId: "dominos", total: 9999, validTill: "2027-05-13", rewards: [{ ...win("a", "DOQ7-4K8P", "₹9,999 off"), validFrom: "2026-11-13", validTill: "2027-05-13", ref: "FL-1" }] };
    state.partnerById = () => ({ id: "dominos", name: "Domino's", redeemUrl: "https://order.example/dominos" });
    render(<LootClaimedScreen />);

    expect(screen.getByText("DOQ7-4K8P")).toBeInTheDocument();
    expect(screen.queryByText("1 Reward")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy code" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Redeem now/ })).toHaveAttribute("href", "https://order.example/dominos");
  });

  it("links back to the Loot when nothing was claimed", async () => {
    state.lootClaim = null;
    render(<LootClaimedScreen />);

    await userEvent.click(screen.getByRole("button", { name: "See the Loot" }));
    expect(open).toHaveBeenCalledWith("loot");
  });
});

describe("couponValues", () => {
  const titled = (...titles: string[]) => titles.map((title, i) => win(String(i), `C${i}`, title));

  it("keeps the values in the titles when they add up to the total", () => {
    expect(couponValues({ total: 9999, rewards: titled("₹5,000 off", "₹4,999 off") })).toEqual([5000, 4999]);
  });

  it("shares the total evenly when every title repeats it", () => {
    expect(couponValues({ total: 9999, rewards: titled("₹9,999 of Wow! Momo", "₹9,999 of Wow! Momo", "₹9,999 of Wow! Momo") })).toEqual([3333, 3333, 3333]);
  });

  it("shares the total when the titles have no amount", () => {
    expect(couponValues({ total: 9999, rewards: titled("Domino's", "Domino's") })).toEqual([5000, 4999]);
  });

  it("gives the leftover rupees to the first codes so the rows add up to the total", () => {
    const values = couponValues({ total: 10000, rewards: titled("a", "b", "c") });
    expect(values).toEqual([3334, 3333, 3333]);
    expect(values.reduce((sum, value) => sum + value, 0)).toBe(10000);
  });

  it("is empty with no codes", () => {
    expect(couponValues({ total: 9999, rewards: [] })).toEqual([]);
  });
});
