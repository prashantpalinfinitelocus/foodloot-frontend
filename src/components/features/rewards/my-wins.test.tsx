import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MyWins } from "./my-wins";

const open = vi.fn();
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ open }),
  ViewButton: ({ view, children, className }: { view: string; children: ReactNode; className?: string }) => (
    <button type="button" className={className} onClick={() => open(view)}>
      {children}
    </button>
  ),
}));

let state: Record<string, unknown>;
vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));

const win = (id: string) => ({
  id,
  rewardId: "r1",
  partnerId: "dominos",
  tier: "bite",
  title: "Flat ₹150 off",
  subtitle: "Any medium pizza",
  code: "DOQ7",
  ref: "",
  pointsPaid: 900,
  validFrom: "",
  validTill: "2027-05-13",
});

beforeEach(() => {
  open.mockReset();
  state = {
    wins: [win("w1"), win("w2")],
    winsTotal: 2,
    winsHasMore: false,
    winsLoading: false,
    loadMoreWins: vi.fn(),
    partnerById: () => ({ id: "dominos", name: "Domino's", logo: null, scene: null, food: null }),
  };
});

describe("MyWins", () => {
  it("lists wins as cards that open their code", async () => {
    render(<MyWins />);
    expect(screen.getByRole("heading", { name: "2 Rewards" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await userEvent.click(screen.getAllByRole("button", { name: /View code/ })[0]!);
    expect(open).toHaveBeenCalledWith("winDetail", "w1");
  });

  it("shows the claimed Loot once, with all its codes behind it", async () => {
    const coupons = ["l1", "l2", "l3"].map((id) => ({ ...win(id), tier: "loot" }));
    state = {
      ...state,
      wins: [...coupons, win("w1")],
      winsTotal: 4,
      lootClaim: { partnerId: "dominos", total: 9999, rewards: coupons, validTill: "2027-06-09" },
    };
    render(<MyWins />);
    expect(screen.getByRole("heading", { name: "2 Rewards" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: /₹9,999 Loot · 3 codes.*View codes/ }));
    expect(open).toHaveBeenCalledWith("lootClaimed");
  });

  it("shows a spinner while more wins load", () => {
    state = { ...state, wins: [win("w1")], winsTotal: 1, winsLoading: true };
    render(<MyWins />);
    expect(screen.getByRole("heading", { name: "1 Reward" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("invites an empty user to browse rewards", async () => {
    state = { ...state, wins: [], winsTotal: 0 };
    render(<MyWins />);
    expect(screen.getByRole("heading", { name: "Nothing here just yet" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Browse rewards" }));
    expect(open).toHaveBeenCalledWith("rewards");
  });
});
