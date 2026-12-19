import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POPPED_MS, PointsPopped, TOTAL_MS } from "./points-popped";

type Img = { src: string; width: number; height: number } | null;
let code: { bottleCap: Img };
vi.mock("@/components/common/assets-provider", () => ({ useAssets: () => ({ code }) }));

const vibrate = vi.fn(() => true);
Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });

const result = { pointsAdded: 410, newBalance: 7620, lootUnlocked: false };

beforeEach(() => {
  vibrate.mockClear();
  code = { bottleCap: null };
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PointsPopped", () => {
  it("pops the Points, then counts up the total and finishes", () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<PointsPopped result={result} onBack={vi.fn()} onDone={onDone} />);

    expect(screen.getByRole("dialog", { name: "Enter unique code" })).toBeInTheDocument();
    expect(screen.getByText("+410")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(POPPED_MS));
    expect(screen.getByText("You've got")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "7,620" })).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(TOTAL_MS));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("celebrates once the cap has landed", () => {
    vi.useFakeTimers();
    render(<PointsPopped result={result} onBack={vi.fn()} onDone={vi.fn()} />);
    expect(vibrate).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(500));
    expect(vibrate).toHaveBeenCalledWith([24, 40, 24, 40, 60]);
  });

  it("starts focused on Back, which leaves the celebration", async () => {
    const onBack = vi.fn();
    render(<PointsPopped result={result} onBack={onBack} onDone={vi.fn()} />);

    const back = screen.getByRole("button", { name: "Back" });
    expect(back).toHaveFocus();
    await userEvent.click(back);
    expect(onBack).toHaveBeenCalled();
  });

  it("rains separate food icons, shipped with the app", async () => {
    render(<PointsPopped result={result} onBack={vi.fn()} onDone={vi.fn()} />);
    const pile = await screen.findByTestId("food-pile");
    expect(pile.querySelectorAll("img").length).toBeGreaterThan(1);
    expect(pile.querySelector("img")).toHaveAttribute("src", "/images/food-icons/food-icon-momo.svg");
  });

  it("moves the one cap from the centre onto the total card (Figma Smart animate)", () => {
    vi.useFakeTimers();
    code = { bottleCap: { src: "/bottle-cap.png", width: 680, height: 613 } };
    render(<PointsPopped result={result} onBack={vi.fn()} onDone={vi.fn()} />);
    const cap = screen.getByTestId("points-cap");
    expect(cap).toHaveAttribute("data-phase", "popped");
    expect(cap).toHaveClass("translate-y-[78px]");

    act(() => vi.advanceTimersByTime(POPPED_MS));
    expect(screen.getByTestId("points-cap")).toBe(cap);
    expect(cap).toHaveAttribute("data-phase", "total");
    expect(cap).toHaveClass("translate-y-[14px]", "scale-[0.3647]", "transition-[translate,scale]", "duration-[400ms]");
    expect(screen.getByText("+410").parentElement).toHaveClass("opacity-0");
  });
});
