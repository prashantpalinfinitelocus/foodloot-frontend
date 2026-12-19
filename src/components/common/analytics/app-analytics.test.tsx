import { act, render } from "@testing-library/react";
import { StrictMode, useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";
import { setCodeEntryPoint } from "@/lib/analytics/visit";
import type { AppView } from "@/constants/views";

import { captureEvents } from "../../../../tests/analytics";
import { visit } from "../../../../tests/next-router";

import { AppAnalytics } from "./app-analytics";
import { LandingAnalytics } from "./landing-analytics";

const events = captureEvents();

let state: Record<string, unknown>;
vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));

const app: { current: ReturnType<typeof useAppView> | null } = { current: null };
function Grab() {
  const view = useAppView();
  useEffect(() => {
    app.current = view;
  }, [view]);
  return null;
}

const tree = (openingView?: "campaignEnded") => (
  <StrictMode>
    <AppViewProvider openingView={openingView}>
      <AppAnalytics />
      <Grab />
    </AppViewProvider>
  </StrictMode>
);
const renderAt = (url: string) => {
  visit(url);
  return render(tree());
};
const go = (view: AppView, id?: string) => act(() => app.current?.open(view, id));

beforeEach(() => {
  const partners = [{ id: "kfc", name: "KFC" }];
  state = {
    user: { id: "user-1", mobile: "9876543210" },
    balance: 40,
    config: { region: { group: "south_west", label: "South & West" }, tierPoints: {} },
    transactions: [],
    wins: [{ validTill: "2020-01-01" }, { validTill: "2099-01-01" }, { validTill: "" }],
    winsTotal: 3,
    lootUnlocked: false,
    lootClaim: null,
    loot: { threshold: 54600, options: [] },
    partners,
    partnerById: (id: string) => partners.find((partner) => partner.id === id),
  };
});

describe("AppAnalytics", () => {
  it("names the user, by the internal ID only", () => {
    const set = vi.fn();
    const send = window.gtag;
    window.gtag = (...args) => (args[0] === "set" ? set(...args) : send?.(...args));
    renderAt("/");
    expect(set).toHaveBeenCalledWith("set", { user_id: "user-1" });
    expect(set).toHaveBeenCalledWith(
      "set",
      "user_properties",
      expect.objectContaining({ user_region: "south_west", points_balance: 40, points_band: "below_10k", lifetime_points: 40 }),
    );
    expect(JSON.stringify(set.mock.calls)).not.toContain("9876543210");
  });

  it("keeps the lifetime total up while a claim's wallet history is still loading", () => {
    const set = vi.fn();
    window.gtag = set;
    const { rerender } = renderAt("/");
    set.mockClear();
    state = { ...state, balance: 10 };
    rerender(tree());
    expect(set).toHaveBeenCalledWith("set", "user_properties", expect.objectContaining({ points_balance: 10, lifetime_points: 40 }));
  });

  it("reports Home once, through re-renders and new data", () => {
    const { rerender } = renderAt("/");
    state = { ...state, balance: 60 };
    rerender(tree());
    expect(events.all()).toEqual([["home_view", { home_state: "has_points", points_balance: 40 }]]);
  });

  it.each([
    [{ balance: 0 }, "new_user"],
    [{ lootUnlocked: true }, "loot_unlocked"],
    [{ lootUnlocked: true, lootClaim: {} }, "has_points"],
  ])("tells Home's states apart: %o", (over, homeState) => {
    state = { ...state, ...over };
    renderAt("/");
    expect(events.named("home_view")).toEqual([expect.objectContaining({ home_state: homeState })]);
  });

  it("reports each screen as it opens, and again on the next visit", () => {
    renderAt("/");
    setCodeEntryPoint("centre_button");
    go("enterCode");
    go("whereIsMyCode");
    go("myWins");
    go("enterCode");
    expect(events.all().slice(1)).toEqual([
      ["code_entry_view", { entry_point: "centre_button" }],
      ["where_is_my_code_view", {}],
      ["my_wins_view", { active_rewards_count: 2 }],
      ["code_entry_view", {}],
    ]);
  });

  it("reports the campaign's end", () => {
    visit("/");
    render(tree("campaignEnded"));
    expect(events.all()).toEqual([["campaign_ended_view", {}]]);
  });

  it("reports the catalogue and each tier page, but not a change of filter", () => {
    renderAt("/rewards");
    act(() => app.current?.replace("rewards", "kfc"));
    go("rewardsTier", "bite?partner=kfc");
    expect(events.all()).toEqual([
      ["reward_catalogue_view", { view: "accordion", user_region: "south_west" }],
      ["reward_catalogue_view", { view: "bite", user_region: "south_west" }],
    ]);
  });

  it("says where the Loot page was opened from, and which partner's it is", () => {
    renderAt("/");
    go("loot");
    go("rewards");
    go("loot", "kfc");
    expect(events.named("loot_page_view")).toEqual([
      { entry_source: "home", loot_status: "locked" },
      { entry_source: "rewards", loot_status: "locked", partner_name: "KFC" },
    ]);
  });

  it("doesn't count the Loot page a claimed Loot skips", () => {
    state = { ...state, lootClaim: {} };
    renderAt("/loot");
    expect(events.named("loot_page_view")).toEqual([]);
  });
});

it("reports the landing page once", () => {
  visit("/");
  render(
    <StrictMode>
      <LandingAnalytics />
    </StrictMode>,
  );
  expect(events.all()).toEqual([["landing", { entry_source: "direct" }]]);
});
