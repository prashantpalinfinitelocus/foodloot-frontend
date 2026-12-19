import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Reward, RewardTier } from "@/types/rewards";

import { CatalogueSourceProvider, type CatalogueLoader } from "./catalogue-source";
import { RewardsCatalogue, SEARCH_TRACK_DELAY_MS } from "./rewards-catalogue";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

vi.mock("@/actions/rewards.actions", () => ({ getCatalogueAction: vi.fn() }));
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: <T,>(value: T) => value }));
const onSessionExpired = vi.fn();
vi.mock("@/hooks/use-session-expired", () => ({ useSessionExpired: () => onSessionExpired }));

const open = vi.fn();
const replace = vi.fn();
vi.mock("@/components/common/app-view", () => ({
  useAppView: () => ({ open, replace }),
  ViewButton: ({ view, children, ...props }: { view: string; children: ReactNode }) => (
    <button type="button" onClick={() => open(view)} {...props}>
      {children}
    </button>
  ),
}));

const partner = (id: string, name: string) => ({ id, name, brandColor: "", redeemUrl: "", logo: null, scene: null, food: null });
const partners = [partner("dominos", "Domino's"), partner("mcdonalds", "McDonald's"), partner("wowMomo", "Wow! Momo")];

const reward = (id: string, tier: RewardTier, partnerId: Reward["partnerId"] = "dominos"): Reward => ({
  id,
  partnerId,
  tier,
  title: "Flat ₹50 off",
  subtitle: "Any pizza",
  value: 50,
  points: 600,
  minimumOrder: "",
  validTill: "2027-05-13",
  stock: "available",
});

const catalogueRewards = [
  reward("t1", "treat"),
  reward("b1", "bite"),
  reward("b2", "bite", "wowMomo"),
  reward("b3", "bite", "mcdonalds"),
  reward("f1", "feast"),
  reward("l1", "loot"),
];

let state: Record<string, unknown>;
vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));

const page = (rewards: Reward[]) => ({ ok: true as const, data: { rewards, balance: 7620, page: 1, total: rewards.length, hasMore: false } });

function renderCatalogue(loader: CatalogueLoader, initialPartner?: Reward["partnerId"]) {
  return render(
    <CatalogueSourceProvider value={loader}>
      <RewardsCatalogue initialPartner={initialPartner} />
    </CatalogueSourceProvider>,
  );
}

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
  onSessionExpired.mockReset();
  state = {
    balance: 7620,
    rewards: [],
    catalogue: { rewards: catalogueRewards, balance: 7620, page: 1, total: 6, hasMore: false },
    catalogueCounts: { all: 6, treat: 1, bite: 3, feast: 1, loot: 1 },
    homePartners: [
      { id: "dominos", name: "Domino's", offerCount: 3, logo: null, partnerRef: "p-dom" },
      { id: "mcdonalds", name: "McDonald's", offerCount: 1, logo: null },
    ],
    mergeRewards: vi.fn(),
    partnerById: (id: string) => partners.find((item) => item.id === id),
  };
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "vibrate");
  vi.unstubAllGlobals();
});

function stubVibrate() {
  const vibrate = vi.fn(() => true);
  Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  return vibrate;
}

/** Puts the viewport at desktop width (md, 768px and up). */
const stubDesktop = () => vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("min-width: 768px") }));

describe("RewardsCatalogue", () => {
  it("groups the loaded catalogue into the four-tier accordion without fetching, Treat first and open", async () => {
    const loader = vi.fn<CatalogueLoader>();
    renderCatalogue(loader);

    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(["Treat1 offer", "Bite3 offers", "Feast1 offer", "Loot1 offer"]);
    expect(screen.getAllByRole("heading", { level: 2 }).every((heading) => heading.querySelector("svg"))).toBe(true);

    const treat = screen.getByRole("button", { name: /Treat\s*1 offer$/ });
    const bite = screen.getByRole("button", { name: /Bite\s*3 offers/ });
    const feast = screen.getByRole("button", { name: /Feast\s*1 offer$/ });
    expect(treat).toHaveAttribute("aria-expanded", "true");
    expect(bite).toHaveAttribute("aria-expanded", "false");
    expect(within(screen.getByRole("list", { name: "Treat rewards" })).getAllByRole("listitem")).toHaveLength(1);
    expect(loader).not.toHaveBeenCalled();

    await userEvent.click(bite);
    expect(bite).toHaveAttribute("aria-expanded", "true");
    expect(treat).toHaveAttribute("aria-expanded", "false");
    expect(within(screen.getByRole("list", { name: "Bite rewards" })).getAllByRole("listitem")).toHaveLength(3);

    await userEvent.click(feast);
    expect(feast).toHaveAttribute("aria-expanded", "true");
    expect(bite).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(feast);
    expect(feast).toHaveAttribute("aria-expanded", "false");
  });

  it("opens the tier page from View all, carrying the filters", async () => {
    renderCatalogue(vi.fn<CatalogueLoader>());
    await userEvent.click(screen.getByRole("button", { name: /Bite\s*3 offers/ }));
    await userEvent.click(screen.getByRole("button", { name: /View all 3/ }));
    expect(open).toHaveBeenCalledWith("rewardsTier", "bite");
  });

  it("searches each tier and hides tiers without matches", async () => {
    const loader = vi.fn<CatalogueLoader>(async (filters) =>
      page(filters.tier === "bite" ? [reward("b1", "bite")] : filters.tier === "loot" ? [reward("l1", "loot")] : []),
    );
    renderCatalogue(loader);

    await userEvent.type(screen.getByRole("searchbox", { name: "Search brands" }), "dom");

    await waitFor(() => expect(screen.queryByRole("button", { name: /Feast/ })).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Bite\s*1 offer$/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Loot\s*1 offer$/ })).toBeInTheDocument();
    expect(loader).toHaveBeenCalledWith({ search: "dom", partnerId: undefined, eligible: undefined, sort: undefined, tier: "feast" }, 1);
  });

  it("reports a search once its results have settled, not letter by letter", async () => {
    renderCatalogue(async (filters) => page(filters.tier === "bite" ? [reward("b1", "bite")] : []));
    await userEvent.type(screen.getByRole("searchbox", { name: "Search brands" }), "dom");
    await waitFor(() => expect(events.named("reward_search")).toHaveLength(1), { timeout: SEARCH_TRACK_DELAY_MS + 1000 });
    expect(events.named("reward_search")).toEqual([{ search_term: "dom", results_count: 1 }]);
  });

  it.each(["9876543210", "me@mail.com", "7KQ29XLMA4"])("never reports %s typed into the search", async (text) => {
    renderCatalogue(async () => page([]));
    await userEvent.type(screen.getByRole("searchbox", { name: "Search brands" }), text);
    await new Promise((resolve) => setTimeout(resolve, SEARCH_TRACK_DELAY_MS + 200));
    // Nor the first letters of it, which were on screen only while typing.
    expect(events.named("reward_search")).toEqual([]);
  });

  it("searches every apostrophe kind as the plain one, and echoes the text as typed", async () => {
    const loader = vi.fn<CatalogueLoader>(async () => page([]));
    renderCatalogue(loader);

    await userEvent.type(screen.getByRole("searchbox", { name: "Search brands" }), "mcdonaldʼs");

    await waitFor(() => expect(loader).toHaveBeenCalledWith(expect.objectContaining({ search: "mcdonald's" }), 1));
    expect(await screen.findByText("0 Brands For “mcdonaldʼs”")).toBeInTheDocument();
  });

  it("stops loading and asks to remove special characters when a search is blocked (B5-01)", async () => {
    // A firewall 403 in place of the server action's answer makes the call throw.
    renderCatalogue(vi.fn<CatalogueLoader>(async (filters) => {
      if (filters.search) throw new Error("An unexpected response was received from the server.");
      return page([]);
    }));

    await userEvent.type(screen.getByRole("searchbox", { name: "Search brands" }), "<img src=x>");

    expect(await screen.findByRole("heading", { name: "Not found" })).toBeInTheDocument();
    expect(screen.getByText("We couldn't search for that. Remove any special characters and try again.")).toBeInTheDocument();
    expect(screen.queryByText("Loading rewards", { selector: "p:not(.sr-only)" })).toBeNull();
  });

  it("shows Not found when no tier matches, and clears the search", async () => {
    renderCatalogue(vi.fn<CatalogueLoader>(async () => page([])));

    await userEvent.type(screen.getByRole("searchbox", { name: "Search brands" }), "kfc");

    expect(await screen.findByRole("heading", { name: "Not found" })).toBeInTheDocument();
    expect(screen.getByText("0 Brands For “kfc”")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Clear search" }).at(-1)!);
    expect(await screen.findByRole("button", { name: /Bite\s*3 offers/ })).toBeInTheDocument();
  });

  it("sorts every tier from the sheet, which offers only Figma's four sort options", async () => {
    const loader = vi.fn<CatalogueLoader>(async () => page([]));
    renderCatalogue(loader);

    await userEvent.click(screen.getByRole("button", { name: "Sort and filter" }));
    const sheet = within(screen.getByRole("dialog", { name: "Sort by" }));
    expect(sheet.getAllByRole("radio").map((option) => option.querySelector("span > span")?.textContent)).toEqual([
      "Value: low to high",
      "Value: high to low",
      "Points: fewest first",
      "Points: most first",
    ]);
    // Only the sort options: no Eligible switch (SHOW_ELIGIBLE_TOGGLE) and no Partner chips (SHOW_SHEET_FILTERS).
    expect(sheet.queryByRole("switch", { name: "Eligible" })).not.toBeInTheDocument();
    expect(sheet.queryByRole("button", { name: "All partners" })).not.toBeInTheDocument();

    expect(sheet.getByRole("radio", { name: /Value: low to high/ })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(sheet.getByRole("radio", { name: /Points: most first/ }));
    expect(events.named("reward_sort")).toEqual([{ sort_option: "points_desc" }]);
    for (const tier of ["treat", "bite", "feast", "loot"] as const) {
      await waitFor(() => expect(loader).toHaveBeenCalledWith(expect.objectContaining({ sort: "points_desc", tier }), 1));
    }
  });

  it("filters by the partner picked on Home, and drops the filter from its chip", async () => {
    const loader = vi.fn<CatalogueLoader>(async (filters) => page(filters.tier === "bite" ? [reward("b1", "bite")] : []));
    renderCatalogue(loader, "dominos");

    await waitFor(() => expect(loader).toHaveBeenCalledWith(expect.objectContaining({ partnerId: "p-dom" }), 1));
    expect(await screen.findByRole("button", { name: /Bite\s*1 offer$/ })).toBeInTheDocument();
    // The partner filter lives outside the sort sheet now, so the sort button carries no "filters on" badge.
    expect(screen.queryByTestId("filters-badge")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Remove partner filter/ }));
    expect(replace).toHaveBeenLastCalledWith("rewards", undefined);
  });

  it("shows an empty state for a partner without rewards, and clears it", async () => {
    renderCatalogue(vi.fn<CatalogueLoader>(async () => page([])), "mcdonalds");

    expect(await screen.findByRole("heading", { name: "No rewards here" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(replace).toHaveBeenLastCalledWith("rewards", undefined);
  });

  it("ends the session when the backend says it expired", async () => {
    onSessionExpired.mockReturnValue(true);
    const loader = vi.fn<CatalogueLoader>(async () => ({ ok: false as const, error: { code: "SESSION_EXPIRED" as const, message: "" } }));
    renderCatalogue(loader);

    await userEvent.type(screen.getByRole("searchbox", { name: "Search brands" }), "x");
    await waitFor(() => expect(onSessionExpired).toHaveBeenCalledWith("SESSION_EXPIRED"));
  });

  it("ticks when switching tiers and sort order", async () => {
    const vibrate = stubVibrate();
    renderCatalogue(vi.fn<CatalogueLoader>(async () => page([])));

    await userEvent.click(screen.getByRole("button", { name: /Feast\s*1 offer$/ }));
    expect(vibrate).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Sort and filter" }));
    await userEvent.click(screen.getByRole("radio", { name: /Value: low to high/ }));
    expect(vibrate).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Sort and filter" }));
    await userEvent.click(screen.getByRole("radio", { name: /Points: most first/ }));
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  describe("on desktop", () => {
    it("selects a tier from the list instead of toggling it, and opens the Loot page for Loot", async () => {
      stubDesktop();
      renderCatalogue(vi.fn<CatalogueLoader>());

      const bite = screen.getByRole("button", { name: /Bite\s*3 offers/ });
      const feast = screen.getByRole("button", { name: /Feast\s*1 offer$/ });
      await userEvent.click(bite);
      expect(bite).toHaveAttribute("aria-expanded", "true");

      await userEvent.click(feast);
      expect(feast).toHaveAttribute("aria-expanded", "true");
      expect(bite).toHaveAttribute("aria-expanded", "false");
      await userEvent.click(feast);
      expect(feast).toHaveAttribute("aria-expanded", "true");

      await userEvent.click(screen.getByRole("button", { name: /Loot\s*1 offer$/ }));
      expect(open).toHaveBeenCalledWith("loot");
      expect(feast).toHaveAttribute("aria-expanded", "true");
    });
  });
});
