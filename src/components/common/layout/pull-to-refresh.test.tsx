import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PULL, PullToRefresh } from "./pull-to-refresh";

const onRefresh = vi.fn();
let phone = true;

beforeEach(() => {
  phone = true;
  onRefresh.mockReset();
  vi.stubGlobal("matchMedia", () => ({ matches: phone }));
  vi.stubGlobal("scrollY", 0);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.style.overflow = "";
});

function page() {
  render(
    <>
      <PullToRefresh onRefresh={onRefresh} />
      <p>Home</p>
      <div data-testid="fixed" style={{ position: "fixed" }}>Buy now</div>
      <input aria-label="Search" />
    </>,
  );
  return screen.getByText("Home");
}

/** A finger pulling `distance` px down from y = 100, and letting go. */
function pull(target: Element, distance: number, across = 0) {
  act(() => drag(target, distance, across));
}

function drag(target: Element, distance: number, across: number) {
  const touch = (y: number, x = 50) => ({ identifier: 1, target, clientX: x, clientY: y }) as unknown as Touch;
  target.dispatchEvent(new TouchEvent("touchstart", { touches: [touch(100)], bubbles: true }));
  for (let step = 1; step <= 5; step += 1) {
    const at = touch(100 + (distance * step) / 5, 50 + (across * step) / 5);
    target.dispatchEvent(new TouchEvent("touchmove", { touches: [at], bubbles: true }));
  }
  target.dispatchEvent(new TouchEvent("touchend", { touches: [], bubbles: true }));
}

const enough = PULL.threshold / PULL.resistance + 10;

describe("PullToRefresh", () => {
  it("refreshes the page once pulled past the mark from the top", () => {
    pull(page(), enough);

    expect(onRefresh).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveTextContent("Refreshing");
  });

  it("brings the circle down with the finger and sends it back on a short pull", () => {
    const target = page();
    const circle = screen.getByTestId("pull-to-refresh");

    pull(target, 60);

    expect(onRefresh).not.toHaveBeenCalled();
    expect(circle.style.transform).toBe("translateY(0px)");
  });

  it("is not a refresh when the page is scrolled down, a pop-up is open or the keyboard is up", () => {
    const target = page();

    vi.stubGlobal("scrollY", 300);
    pull(target, enough);
    vi.stubGlobal("scrollY", 0);

    document.body.style.overflow = "hidden";
    pull(target, enough);
    document.body.style.overflow = "";

    screen.getByRole("textbox", { name: "Search" }).focus();
    pull(target, enough);

    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("drops the refresh when a pop-up opens during the pull", () => {
    const target = page();
    const touch = (y: number) => ({ identifier: 1, target, clientX: 50, clientY: y }) as unknown as Touch;

    act(() => {
      target.dispatchEvent(new TouchEvent("touchstart", { touches: [touch(100)], bubbles: true }));
      target.dispatchEvent(new TouchEvent("touchmove", { touches: [touch(100 + enough)], bubbles: true }));
      document.body.style.overflow = "hidden";
      target.dispatchEvent(new TouchEvent("touchend", { touches: [], bubbles: true }));
    });

    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("ignores a pull that starts on something fixed, and a sideways swipe", () => {
    const target = page();

    pull(screen.getByTestId("fixed"), enough);
    pull(target, 30, 200);

    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("does nothing on a computer", () => {
    phone = false;
    pull(page(), enough);

    expect(onRefresh).not.toHaveBeenCalled();
  });
});
