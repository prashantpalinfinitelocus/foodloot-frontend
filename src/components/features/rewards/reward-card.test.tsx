import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Reward, Win } from "@/types/rewards";

import { RewardCard, WinCard } from "./reward-card";

const open = vi.fn();
vi.mock("@/components/common/app-view", () => ({ useAppView: () => ({ open }) }));
const partner = {
  id: "dominos",
  name: "Domino's",
  brandColor: "",
  redeemUrl: "",
  logo: { src: "/logo.png", width: 40, height: 40 },
  scene: { src: "/scene.png", width: 400, height: 200 },
  food: null,
};
let balance = 7620;
let lootClaimed = false;
vi.mock("@/components/common/app-data", () => ({ useAppData: () => ({ partnerById: () => partner, balance, lootClaim: null, loot: { alreadyClaimed: lootClaimed } }) }));

const reward: Reward = {
  id: "r1",
  partnerId: "dominos",
  tier: "bite",
  title: "Flat ₹50 off",
  subtitle: "+ ₹100 Paytm cashback",
  value: 50,
  points: 600,
  minimumOrder: "",
  validTill: "",
  stock: "available",
};

beforeEach(() => {
  open.mockReset();
  balance = 7620;
  lootClaimed = false;
});

describe("RewardCard", () => {
  it("shows the offer and opens its detail", async () => {
    render(<RewardCard reward={reward} size="compact" />);
    expect(screen.getByText("Flat ₹50 off + ₹100 Paytm cashback")).toBeInTheDocument();
    expect(screen.getByText("Bite")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /600 Points/ }));
    expect(open).toHaveBeenCalledWith("rewardDetail", "r1");
  });

  it("sends Loot rewards to the Loot screen and labels stock", async () => {
    const { rerender } = render(<RewardCard reward={{ ...reward, tier: "loot", stock: "few" }} />);
    expect(screen.getByText("Only a few left")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button"));
    expect(open).toHaveBeenCalledWith("loot", "dominos");

    rerender(<RewardCard reward={{ ...reward, stock: "soldOut", unavailableLabel: "Coming soon" }} />);
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    rerender(<RewardCard reward={{ ...reward, stock: "soldOut" }} />);
    expect(screen.getByText("Sold out")).toBeInTheDocument();
  });
});

describe("RewardCard once the Loot is claimed", () => {
  it("fades every Loot card and says Claimed, and leaves the other tiers alone", () => {
    lootClaimed = true;
    const { rerender } = render(<RewardCard reward={{ ...reward, tier: "loot" }} />);
    expect(screen.getByText("Claimed")).toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveClass("opacity-55");
    rerender(<RewardCard reward={reward} />);
    expect(screen.queryByText("Claimed")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).not.toHaveClass("opacity-55");
  });
});

describe("RewardCard on desktop", () => {
  it("says how many more Points an unaffordable reward needs (the desktop stub)", () => {
    balance = 100;
    render(<RewardCard reward={reward} />);
    expect(screen.getByText("500 more Points needed")).toBeInTheDocument();
  });

  it("greys only the Points bar of an unaffordable reward, and keeps an affordable one red", () => {
    balance = 100;
    const { rerender } = render(<RewardCard reward={reward} />);
    expect(screen.getByText("500 more Points needed").closest("span.block")).toHaveClass("bg-[#e0e0e0]");
    balance = 5000;
    rerender(<RewardCard reward={reward} />);
    expect(screen.getByText("600 Points").closest("span.block")).toHaveClass("bg-brand");
  });

  it("fades the whole card of an unaffordable reward as one picture, not part by part", () => {
    balance = 100;
    render(<RewardCard reward={reward} />);
    expect(screen.getByRole("button")).toHaveClass("opacity-55");
  });

  it("keeps the Points stub when the reward is affordable or sold out", () => {
    const { rerender } = render(<RewardCard reward={reward} />);
    expect(screen.queryByText(/^Need/)).not.toBeInTheDocument();
    balance = 100;
    rerender(<RewardCard reward={{ ...reward, stock: "soldOut" }} />);
    expect(screen.queryByText(/^Need/)).not.toBeInTheDocument();
    expect(screen.getByText("Sold out")).toBeInTheDocument();
  });
});

describe("WinCard", () => {
  it("shows validity and opens the code", async () => {
    const win: Win = {
      id: "w1",
      rewardId: "r1",
      partnerId: "dominos",
      tier: "bite",
      title: "Flat ₹150 off",
      subtitle: "Any medium pizza",
      code: "DOQ7",
      ref: "",
      pointsPaid: 900,
      validFrom: "2026-11-13",
      validTill: "2027-05-13",
    };
    render(<WinCard win={win} />);
    expect(screen.getByText(/^Valid till 13 May/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /View code/ }));
    expect(open).toHaveBeenCalledWith("winDetail", "w1");
  });
});

describe("RewardCard for a partner created in the admin", () => {
  it("renders the card with the backend logo and the reward's own picture", () => {
    Object.assign(partner, { id: "e2e-pizza", name: "E2E Pizza Co", logo: { src: "https://storage.googleapis.com/b/logo.png", width: 110, height: 110 }, scene: null, logoRemote: true });
    render(
      <RewardCard
        reward={{ ...reward, partnerId: "e2e-pizza", imageUrl: "https://storage.googleapis.com/b/card.jpg" }}
      />,
    );
    expect(screen.getByText("E2E Pizza Co")).toBeInTheDocument();
    expect(document.querySelector('img[src="https://storage.googleapis.com/b/card.jpg"]')).not.toBeNull();
    expect(document.querySelector('img[src="https://storage.googleapis.com/b/logo.png"]')).not.toBeNull();
  });
});
