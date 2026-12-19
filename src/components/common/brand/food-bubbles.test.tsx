import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FoodBubbles, POP_TIMING, bubblePlace } from "./food-bubbles";

const visibleCount = (layout: Parameters<typeof bubblePlace>[1]) =>
  Array.from({ length: 11 }, (_, index) => bubblePlace(index, layout)).filter((place) => place.visible).length;

describe("FoodBubbles", () => {
  it("renders decorative bubbles hidden from assistive tech", () => {
    const { container } = render(<FoodBubbles className="z-0" />);
    const root = container.firstElementChild;
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(root).toHaveClass("z-0");
    expect(root?.children).toHaveLength(11);
  });

  it("uses each pop-up's Figma arrangement", () => {
    expect(visibleCount("login")).toBe(11);
    expect(visibleCount("otp")).toBe(10);
    expect(visibleCount("otpError")).toBe(10);
    expect(visibleCount("signup")).toBe(7);

    // The burger bubble: log in, then closer to the card on a wrong code, then smaller and lower for sign up.
    expect(bubblePlace(1, "login")).toMatchObject({ x: -76, y: -116, size: 81 });
    expect(bubblePlace(1, "otpError")).toMatchObject({ x: -78, y: -104 });
    expect(bubblePlace(1, "signup")).toMatchObject({ x: -68, y: -55, size: 63 });
  });

  it("moves bubbles between steps and fades out the ones a step doesn't have", () => {
    const { container, rerender } = render(<FoodBubbles layout="login" />);
    const bubbles = () => Array.from(container.firstElementChild?.children ?? []) as HTMLElement[];
    const spot = (bubble: HTMLElement | undefined) =>
      ["--x", "--y", "--box"].map((name) => bubble?.style.getPropertyValue(name));
    expect(spot(bubbles()[1])).toEqual(["-76px", "-116px", "70px"]);

    rerender(<FoodBubbles layout="signup" />);
    expect(container.firstElementChild).toHaveAttribute("data-layout", "signup");
    expect(spot(bubbles()[1])).toEqual(["-68px", "-55px", "54px"]);
    expect(bubbles().filter((bubble) => bubble.style.opacity === "0")).toHaveLength(4);
  });

  it("has its own, larger arrangement for the 480px desktop pop-up", () => {
    expect(bubblePlace(1, "login", "desktop")).toMatchObject({ x: -88, y: -133, size: 93 });
    expect(bubblePlace(1, "signup", "desktop")).toMatchObject({ x: -77, y: -63, size: 72 });
    const desktopVisible = (layout: Parameters<typeof bubblePlace>[1]) =>
      Array.from({ length: 11 }, (_, index) => bubblePlace(index, layout, "desktop")).filter((place) => place.visible)
        .length;
    // Desktop shows the same bubbles per step as mobile.
    for (const layout of ["login", "otp", "otpError", "signup"] as const) {
      expect(desktopVisible(layout)).toBe(visibleCount(layout));
    }

    const { container } = render(<FoodBubbles layout="otpError" />);
    const burger = container.firstElementChild?.children[1] as HTMLElement;
    expect(burger.style.getPropertyValue("--desktop-x")).toBe("-90px");
    expect(burger.style.getPropertyValue("--desktop-y")).toBe("-119px");
    expect(burger.style.getPropertyValue("--desktop-box")).toBe("80px");
  });

  it("bursts the bubbles out of the bottle's neck when the pop-up opens, nearest first, then lets them bob", () => {
    const { container } = render(<FoodBubbles layout="login" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue("--neck-y")).toBe("-100px");
    expect(root.style.getPropertyValue("--desktop-neck-y")).toBe("-112px");

    const pops = Array.from(root.querySelectorAll<HTMLElement>("[data-bubble-pop]"));
    expect(pops).toHaveLength(11);
    expect(pops.every((pop) => pop.classList.contains("animate-bubble-pop"))).toBe(true);
    const delays = pops.map((pop) => parseInt(pop.style.animationDelay, 10));
    // Each starts a stagger apart, from the first one partway through the pop-up's dissolve.
    expect([...delays].sort((a, b) => a - b)).toEqual(delays.map((_, i) => POP_TIMING.start + i * POP_TIMING.stagger));
    // The little bubble just above the neck comes out before the noodles bubble far up on the left.
    expect(delays[10]).toBeLessThan(delays[0] ?? 0);

    const floats = Array.from(root.querySelectorAll<HTMLElement>("[data-bubble-float]"));
    expect(floats.every((float) => float.classList.contains("animate-bubble-float"))).toBe(true);
    floats.forEach((float, i) => {
      expect(parseInt(float.style.animationDelay, 10)).toBe((delays[i] ?? 0) + POP_TIMING.duration);
    });
    expect(new Set(floats.map((float) => float.style.animationDuration)).size).toBeGreaterThan(1);
  });

  it("pops out of the lower neck of Sign up's smaller bottle", () => {
    const { container } = render(<FoodBubbles layout="signup" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue("--neck-y")).toBe("-76px");
    expect(root.style.getPropertyValue("--desktop-neck-y")).toBe("-88px");
  });
});
