import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Reward } from "@/types/rewards";

import { CatalogueSourceProvider, type CatalogueLoader } from "./catalogue-source";
import { RewardsTierScreen } from "./rewards-tier-screen";

vi.mock("@/actions/rewards.actions", () => ({ getCatalogueAction: vi.fn() }));
vi.mock("@/hooks/use-session-expired", () => ({ useSessionExpired: () => vi.fn() }));

const open = vi.fn();
vi.mock("@/components/common/app-view", () => ({ useAppView: () => ({ open, replace: vi.fn() }) }));

const partners = [{ id: "dominos", name: "Domino's", brandColor: "", redeemUrl: "", logo: null, scene: null, food: null }];
const reward = (id: string, stock: Reward["stock"] = "available"): Reward => ({
  id,
  partnerId: "dominos",
  tier: "feast",
  title: "Flat ₹500 off",
  subtitle: "Pizza party pack",
  value: 500,
  points: 3000,
  minimumOrder: "",
  validTill: "",
  stock,
});

let state: Record<string, unknown>;
vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));

beforeEach(() => {
  open.mockReset();
  state = {
    balance: 7620,
    rewards: [],
    catalogue: { rewards: [reward("f1"), reward("f2", "soldOut")], balance: 7620, page: 1, total: 2, hasMore: false },
    catalogueCounts: { all: 2, bite: 0, feast: 2, loot: 0 },
    mergeRewards: vi.fn(),
    partnerById: () => partners[0],
  };
});

const renderScreen = (viewId: string | undefined, loader: CatalogueLoader = vi.fn()) =>
  render(
    <CatalogueSourceProvider value={loader}>
      <RewardsTierScreen viewId={viewId} />
    </CatalogueSourceProvider>,
  );

describe("RewardsTierScreen", () => {
  it("lists every reward in the tier from the loaded catalogue", () => {
    renderScreen("feast");
    expect(screen.getByRole("heading", { level: 1, name: "Feast rewards" })).toBeInTheDocument();
    expect(screen.getByText("2 offers")).toBeInTheDocument();
    const items = within(screen.getByRole("list", { name: "Feast rewards" })).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[1]!).getByText("Sold out")).toBeInTheDocument();
  });

  it("loads the tier with the accordion's filters", async () => {
    const loader = vi.fn<CatalogueLoader>(async () => ({
      ok: true,
      data: { rewards: [reward("f1")], balance: 7620, page: 1, total: 1, hasMore: false },
    }));
    renderScreen("feast?q=dom&sort=value_desc", loader);

    expect(await screen.findByText("1 offer")).toBeInTheDocument();
    expect(loader).toHaveBeenCalledWith(
      { search: "dom", partnerId: undefined, eligible: undefined, sort: "value_desc", tier: "feast" },
      1,
    );
  });

  it("opens a reward and shows an empty state", async () => {
    renderScreen("feast");
    await userEvent.click(screen.getAllByRole("button", { name: /Domino's/ })[0]!);
    expect(open).toHaveBeenCalledWith("rewardDetail", "f1");

    state.catalogueCounts = { all: 0, bite: 0, feast: 0, loot: 0 };
    state.catalogue = { rewards: [], balance: 0, page: 1, total: 0, hasMore: false };
    renderScreen("loot");
    expect(screen.getByRole("heading", { name: "No rewards here" })).toBeInTheDocument();
  });

  it("falls back to the rewards hub for a bad id", async () => {
    renderScreen("snack");
    await userEvent.click(screen.getByRole("button", { name: "Browse rewards" }));
    expect(open).toHaveBeenCalledWith("rewards");
  });
});
