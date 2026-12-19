import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FoodPile } from "./food-pile";

let frames: FrameRequestCallback[] = [];
let now = 0;

function runFrames(count: number, ms = 16) {
  for (let i = 0; i < count; i++) {
    now += ms;
    const pending = frames;
    frames = [];
    act(() => pending.forEach((callback) => callback(now)));
  }
}

function setViewport(width: number, reducedMotion = false) {
  Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({ matches: reducedMotion && query.includes("reduce"), media: query }) as MediaQueryList,
  });
}

function box(width: number, height: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    top: 0, left: 0, right: width, bottom: height, width, height, x: 0, y: 0, toJSON: () => ({}),
  } as DOMRect);
}

const positions = () =>
  [...screen.getByTestId("food-pile").children].map((node) => {
    const match = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec((node as HTMLElement).style.transform);
    return { x: Number(match?.[1]), y: Number(match?.[2]) };
  });

beforeEach(() => {
  frames = [];
  now = 0;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  vi.spyOn(performance, "now").mockImplementation(() => now);
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, "matchMedia");
});

describe("FoodPile", () => {
  it("drops Figma's 27 separate icons on a phone, at their own size", () => {
    setViewport(393);
    box(393, 800);
    render(<FoodPile floorRef={createRef()} />);
    const pile = screen.getByTestId("food-pile");
    expect(pile.querySelectorAll("img")).toHaveLength(27);
    expect(pile).toHaveAttribute("data-scale", "1");
    expect(pile.querySelector("img")).toHaveAttribute("src", "/images/food-icons/food-icon-momo.svg");
  });

  it("fills the desktop width with the pile three times over, at 1.5×", () => {
    setViewport(1440);
    box(1440, 760);
    render(<FoodPile floorRef={createRef()} />);
    expect(screen.getByTestId("food-pile").querySelectorAll("img")).toHaveLength(81);
    expect(screen.getByTestId("food-pile")).toHaveAttribute("data-scale", "1.5");
  });

  it("rains the food in from above the screen and piles it at the bottom", () => {
    setViewport(393);
    box(393, 800);
    render(<FoodPile floorRef={createRef()} />);
    expect(Math.max(...positions().map((p) => p.y))).toBeLessThan(0);

    runFrames(240);
    const landed = positions();
    expect(Math.min(...landed.map((p) => p.y))).toBeGreaterThan(400);
    expect(Math.max(...landed.map((p) => p.y))).toBeLessThanOrEqual(800);
  });

  it("slides the pile to the side the phone is turned towards", () => {
    setViewport(393);
    box(393, 800);
    render(<FoodPile floorRef={createRef()} />);
    runFrames(180);

    const turned = Object.assign(new Event("deviceorientation"), { beta: 0, gamma: 90 });
    act(() => {
      window.dispatchEvent(turned);
    });
    runFrames(240);
    const xs = positions().map((p) => p.x);
    expect(xs.reduce((sum, x) => sum + x, 0) / xs.length).toBeGreaterThan(220);
  });

  it("shows the pile already settled, and still, with reduced motion", () => {
    setViewport(393, true);
    box(393, 800);
    render(<FoodPile floorRef={createRef()} />);
    expect(frames).toHaveLength(0);
    expect(Math.min(...positions().map((p) => p.y))).toBeGreaterThan(400);
  });
});
