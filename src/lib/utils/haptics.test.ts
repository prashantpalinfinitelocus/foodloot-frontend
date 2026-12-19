import { afterEach, describe, expect, it, vi } from "vitest";

import { HAPTICS, haptic } from "./haptics";

function stubVibrate() {
  const vibrate = vi.fn(() => true);
  Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  return vibrate;
}

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce") }));
}

describe("haptic", () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, "vibrate");
    vi.unstubAllGlobals();
  });

  it("does nothing where the browser can't vibrate (desktop, iOS)", () => {
    expect(haptic("success")).toBe(false);
  });

  it("vibrates with the pattern for the moment", () => {
    const vibrate = stubVibrate();
    stubReducedMotion(false);

    expect(haptic("tap")).toBe(true);
    expect(vibrate).toHaveBeenLastCalledWith(HAPTICS.tap);
    haptic("error");
    expect(vibrate).toHaveBeenLastCalledWith([...HAPTICS.error]);
  });

  it("stays still for people who prefer reduced motion", () => {
    const vibrate = stubVibrate();
    stubReducedMotion(true);

    expect(haptic("celebrate")).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();
  });
});
