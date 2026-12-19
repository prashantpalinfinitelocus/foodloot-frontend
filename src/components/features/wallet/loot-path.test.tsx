import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DESKTOP_TRAVEL, LootPath, PATH_TIMING, buildLootPath, capProgress, tierEntryPoints } from "./loot-path";

/** A stop's status line, whose parts sit in separate spans (desktop breaks some onto two lines). */
const status = (text: string) =>
  screen.getByText((_, element) => element?.textContent === text && element.tagName === "SPAN" && element.children.length > 0);

const open = vi.fn();
let state: Record<string, unknown>;

vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));
vi.mock("@/components/common/app-view", () => ({ useAppView: () => ({ open }) }));
vi.mock("@/components/common/brand/bottle-cap", () => ({ BottleCap: () => null }));

const thresholds = { treat: 600, bite: 3000, feast: 7500, loot: 54840 };

beforeEach(() => {
  open.mockReset();
  state = {
    balance: 7620,
    rewards: [
      { tier: "treat", points: 900 },
      { tier: "treat", points: 600 },
      { tier: "bite", points: 3000 },
      { tier: "feast", points: 7500 },
    ],
    loot: { threshold: 54840, valueInr: 9999 },
    lootUnlocked: false,
    lootClaim: null,
  };
});

describe("buildLootPath", () => {
  it("puts a new user below every stop", () => {
    const path = buildLootPath(0, thresholds, false);
    expect(path.markerAt).toBe(4);
    expect(path.nextStop?.tier).toBe("treat");
  });

  it("puts the marker between the reached and unreached stops", () => {
    const path = buildLootPath(900, thresholds, false);
    expect(path.stops.map((stop) => [stop.tier, stop.unlocked, stop.next])).toEqual([
      ["loot", false, false],
      ["feast", false, false],
      ["bite", false, true],
      ["treat", true, false],
    ]);
    expect(path.markerAt).toBe(3);
  });

  it("puts the marker on top once everything is unlocked", () => {
    const path = buildLootPath(54840, thresholds, false);
    expect(path.markerAt).toBe(0);
    expect(path.nextStop).toBeUndefined();
  });

  it("trusts the backend's Loot unlock flag", () => {
    expect(buildLootPath(100, thresholds, true).stops[0]?.unlocked).toBe(true);
  });
});

describe("capProgress", () => {
  it("moves with Points between the last unlocked stop and the next", () => {
    expect(capProgress(0, 0, 100)).toBe(0);
    expect(capProgress(60, 0, 100)).toBeCloseTo(0.6);
    expect(capProgress(70, 0, 100)).toBeGreaterThan(capProgress(60, 0, 100));
    expect(capProgress(150, 100, 300)).toBeCloseTo(0.25);
    expect(capProgress(500, 0, 100)).toBe(1);
    expect(capProgress(5, 10, 10)).toBe(0);
  });
});

describe("tierEntryPoints", () => {
  it("uses the cheapest reward of the tier, or a default", () => {
    expect(tierEntryPoints([{ tier: "treat", points: 900 }, { tier: "treat", points: 600 }] as never, "treat")).toBe(600);
    expect(tierEntryPoints([], "treat")).toBe(30);
    expect(tierEntryPoints([], "feast")).toBe(280);
    expect(tierEntryPoints([], "bite")).toBe(100);
    expect(tierEntryPoints([], "feast")).toBe(280);
  });
});

describe("LootPath", () => {
  it("shows the next stop and how far away it is", async () => {
    render(<LootPath />);

    expect(screen.getByText("Next up")).toBeInTheDocument();
    expect(screen.getByText("Loot · ₹9,999")).toBeInTheDocument();
    expect(screen.getByText("47,220 points to your Loot")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progress to Loot" })).toHaveAttribute("aria-valuenow", "7620");
    expect(status("Entry wins · unlocked")).toBeInTheDocument();
    expect(status("Habit reward · unlocked")).toBeInTheDocument();
    expect(status("Loyalty reward · unlocked")).toBeInTheDocument();
    expect(status("Big reward · Keep collecting.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Claim Feast rewards" }));
    expect(open).toHaveBeenCalledWith("rewardsTier", "feast");

    await userEvent.click(screen.getByRole("button", { name: /Loot · ₹9,999/ }));
    expect(open).toHaveBeenCalledWith("loot");
  });

  it("reads the tier levels from the backend config before the catalogue", () => {
    state.config = { tierPoints: { treat: 250, bite: 500, feast: 2500, loot: 50000 } };
    state.balance = 0;
    render(<LootPath />);
    expect(status("Entry wins · 250 points to unlock")).toBeInTheDocument();
    expect(status("Habit reward · 500 points to unlock")).toBeInTheDocument();
  });

  it("counts down to the next stop once Points go towards it, as in Figma 16d", () => {
    state.config = { tierPoints: { treat: 600, bite: 3000, feast: 7500, loot: 54600 } };
    state.balance = 900;
    render(<LootPath />);
    expect(screen.getByText("Next up")).toBeInTheDocument();
    expect(status("Habit reward · 2,100 points to go")).toBeInTheDocument();
    expect(screen.getByText("2,100 points to your Bite")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Claim Treat rewards" })).toHaveTextContent("Claim");
  });

  it("guides a new user to the first Treat", () => {
    state.balance = 0;
    render(<LootPath />);

    const items = within(screen.getByRole("list", { name: "Your path to the Loot" })).getAllByRole("listitem");
    expect(items).toHaveLength(5);
    expect(items.at(-1)).toHaveTextContent("600 points to your Treat");
    expect(status("Loyalty reward · 7,500 points to unlock")).toBeInTheDocument();
    expect(status("Habit reward · 3,000 points to unlock")).toBeInTheDocument();
    // Figma 16c: nothing earned towards the first stop yet, so it reads like the locked ones.
    expect(status("Entry wins · 600 points to unlock")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Claim/ })).not.toBeInTheDocument();
  });

  it("lets a user with everything unlocked claim the Loot, then view it", async () => {
    state.balance = 54840;
    state.lootUnlocked = true;
    const { rerender } = render(<LootPath />);

    expect(screen.getByText("Everything unlocked")).toBeInTheDocument();
    expect(status("Big reward · Unlocked")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Claim Loot rewards" }));
    expect(open).toHaveBeenCalledWith("loot");

    state.lootClaim = { partnerId: "dominos" };
    rerender(<LootPath />);
    expect(status("Big reward · Claimed")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "View Loot rewards" }));
    expect(open).toHaveBeenCalledWith("lootClaimed");
  });

  it("enters from the bottom up: rows rise in turn, the cap jumps from the bottom, the bar grows, claims pop in", () => {
    state.balance = 3000;
    render(<LootPath />);

    const rows = within(screen.getByRole("list", { name: "Your path to the Loot" })).getAllByRole("listitem");
    const rowDelays = rows.map((row) => parseInt(row.style.animationDelay, 10));
    expect(rows.every((row) => row.classList.contains("animate-wallet-rise"))).toBe(true);
    expect(rowDelays).toEqual([...rowDelays].sort((a, b) => b - a));
    expect(rowDelays.at(-1)).toBe(0);

    const cap = screen.getByTestId("path-cap");
    expect(cap).toHaveClass("animate-cap-jump");
    expect(cap.style.getPropertyValue("--cap-from")).toMatch(/^\d+(\.\d+)?px$/);

    const bar = screen.getByTestId("path-progress");
    expect(bar).toHaveClass("animate-bar-grow");
    expect(bar.style.animationDelay).toBe(`${PATH_TIMING.barDelay}ms`);

    const treat = screen.getByRole("button", { name: "Claim Treat rewards" });
    const bite = screen.getByRole("button", { name: "Claim Bite rewards" });
    expect(treat).toHaveClass("animate-pop-in");
    expect(parseInt(treat.style.animationDelay, 10)).toBeLessThan(parseInt(bite.style.animationDelay, 10));
  });

  describe("on desktop", () => {
    const animate = vi.fn();

    beforeEach(() => {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        value: (query: string) => ({ matches: query === "(min-width: 768px)", addEventListener: vi.fn(), removeEventListener: vi.fn() }),
      });
      animate.mockReset().mockReturnValue({ cancel: vi.fn() });
      Object.defineProperty(HTMLElement.prototype, "animate", { configurable: true, value: animate });
    });

    afterEach(() => {
      Reflect.deleteProperty(window, "matchMedia");
      Reflect.deleteProperty(HTMLElement.prototype, "animate");
    });

    it("draws the red track up to the cap, which travels along it from the start while it hops", () => {
      render(<LootPath />);

      expect(screen.getByTestId("path-cap").style.getPropertyValue("--cap-from")).toBe("0px");
      expect(screen.getByTestId("path-track").style.width).toMatch(/^\d+(\.\d+)?px$/);
      expect(animate).toHaveBeenCalledTimes(2);
      const [keyframes, timing] = animate.mock.calls[0] as [Keyframe[], KeyframeAnimationOptions];
      expect(keyframes[0]?.transform).toMatch(/^translateX\(/);
      expect(timing).toMatchObject({ duration: DESKTOP_TRAVEL.duration, delay: PATH_TIMING.capDelay });
      expect(animate.mock.calls[1]?.[0]).toEqual([{ width: "0px" }, { width: screen.getByTestId("path-track").style.width }]);
    });

    it("does not move the cap or grow the track for people who prefer reduced motion", () => {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        value: (query: string) => ({ matches: true, media: query }),
      });
      render(<LootPath />);
      expect(animate).not.toHaveBeenCalled();
    });
  });
});
