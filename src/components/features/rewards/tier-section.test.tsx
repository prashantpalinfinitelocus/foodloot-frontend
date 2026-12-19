import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Reward } from "@/types/rewards";

import { seedFromCatalogue, TierSection } from "./tier-section";

vi.mock("@/components/common/app-view", () => ({ useAppView: () => ({ open: vi.fn() }) }));
vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({
    partnerById: () => ({ id: "dominos", name: "Domino's", logo: null, scene: null, food: null }),
  }),
}));

const reward = (id: string, tier: Reward["tier"]) => ({ id, tier, partnerId: "dominos" }) as Reward;
const catalogue = (rewards: Reward[], hasMore = false) => ({ rewards, balance: 0, page: 1, total: rewards.length, hasMore });

describe("seedFromCatalogue", () => {
  it("takes a tier's offers from the loaded catalogue", () => {
    const rewards = [reward("b1", "bite"), reward("f1", "feast")];
    expect(seedFromCatalogue("bite", catalogue(rewards), { all: 5, treat: 0, bite: 4, feast: 1, loot: 0 })).toEqual({
      items: [rewards[0]],
      total: 4,
      hasMore: true,
    });
    expect(seedFromCatalogue("loot", catalogue(rewards), null)).toEqual({ items: [], total: 0, hasMore: false });
  });

  it("asks for a fetch when the catalogue cannot answer", () => {
    expect(seedFromCatalogue("feast", catalogue([reward("b1", "bite")], true), null)).toBeNull();
    expect(seedFromCatalogue("feast", catalogue([reward("b1", "bite")]), { all: 3, treat: 0, bite: 1, feast: 2, loot: 0 })).toBeNull();
  });
});

describe("TierSection", () => {
  it("shows a tier that starts open without animating, and animates it open when the user opens it", async () => {
    const items = [reward("b1", "bite")];
    const props = { tier: "bite" as const, items, total: 1, loading: false, onViewAll: vi.fn() };
    const { rerender } = render(<TierSection {...props} expanded onToggle={vi.fn()} />);
    const toggle = () => screen.getByRole("heading", { level: 2 }).querySelector("button")!;
    const panel = () => document.getElementById(toggle().getAttribute("aria-controls") ?? "");
    expect(panel()).not.toHaveClass("animate-accordion-tier");

    const onToggle = vi.fn();
    rerender(<TierSection {...props} expanded={false} onToggle={onToggle} />);
    await userEvent.click(toggle());
    expect(onToggle).toHaveBeenCalledOnce();
    rerender(<TierSection {...props} expanded onToggle={onToggle} />);
    expect(panel()).toHaveClass("animate-accordion-tier");
  });

  it("returns the carousel to its first card when the filters change", () => {
    const items = [reward("b1", "bite"), reward("b2", "bite"), reward("b3", "bite")];
    const props = { tier: "bite" as const, items, total: 3, loading: false, expanded: true, onToggle: vi.fn(), onViewAll: vi.fn() };
    const { rerender } = render(<TierSection {...props} resetKey='{"sort":"points"}' />);
    const list = screen.getByRole("list", { name: "Bite rewards" });

    list.scrollLeft = 280;
    rerender(<TierSection {...props} resetKey='{"sort":"points"}' />);
    expect(list.scrollLeft).toBe(280);

    rerender(<TierSection {...props} resetKey='{"search":"dom"}' />);
    expect(list.scrollLeft).toBe(0);
  });

  it("goes back to the first card again once the new filter's results arrive", () => {
    const items = [reward("b1", "bite"), reward("b2", "bite"), reward("b3", "bite")];
    const props = { tier: "bite" as const, total: 3, expanded: true, onToggle: vi.fn(), onViewAll: vi.fn() };
    const { rerender } = render(<TierSection {...props} items={items} loading={false} resetKey="a" />);
    const list = screen.getByRole("list", { name: "Bite rewards" });

    rerender(<TierSection {...props} items={items} loading resetKey="b" />);
    // Snapping is paused while results load, so the browser can't re-snap to the old card.
    expect(list.style.scrollSnapType).toBe("none");
    list.scrollLeft = 300;
    rerender(<TierSection {...props} items={[...items].reverse()} loading={false} resetKey="b" />);
    expect(list.scrollLeft).toBe(0);
    expect(list.style.scrollSnapType).toBe("");

    // Later scrolling by the user is left alone.
    list.scrollLeft = 150;
    rerender(<TierSection {...props} items={[...items].reverse()} loading={false} resetKey="b" />);
    expect(list.scrollLeft).toBe(150);
  });

  it("shows a spinner while its first page loads and toggles", async () => {
    const onToggle = vi.fn();
    render(<TierSection tier="feast" items={[]} total={0} loading expanded onToggle={onToggle} onViewAll={vi.fn()} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Feast/ }));
    expect(onToggle).toHaveBeenCalled();
  });

  it("hides the View all link when everything fits", () => {
    render(
      <TierSection tier="bite" items={[reward("b1", "bite")]} total={1} loading={false} expanded onToggle={vi.fn()} onViewAll={vi.fn()} />,
    );
    expect(screen.queryByRole("button", { name: /View all/ })).not.toBeInTheDocument();
  });

  describe("desktop grid", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("loads the next page when the end of the open tier's grid scrolls into view", () => {
      let reachEnd: (entries: Array<{ isIntersecting: boolean }>) => void = () => {};
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor(callback: typeof reachEnd) {
            reachEnd = callback;
          }
          observe() {}
          disconnect() {}
        },
      );
      const onLoadMore = vi.fn();
      const items = [reward("b1", "bite"), reward("b2", "bite"), reward("b3", "bite")];
      const props = { tier: "bite" as const, items, total: 9, loading: false, onToggle: vi.fn(), onViewAll: vi.fn(), onLoadMore };

      const { rerender } = render(<TierSection {...props} expanded={false} hasMore />);
      reachEnd([{ isIntersecting: true }]);
      expect(onLoadMore).not.toHaveBeenCalled();

      rerender(<TierSection {...props} expanded hasMore />);
      reachEnd([{ isIntersecting: true }]);
      expect(onLoadMore).toHaveBeenCalledTimes(1);
    });
  });
});
