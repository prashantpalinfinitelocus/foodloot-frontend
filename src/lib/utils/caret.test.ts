import { afterEach, describe, expect, it, vi } from "vitest";

import { caretIndexAt, isIos } from "./caret";

describe("caretIndexAt", () => {
  const widths = [10, 10, 10];

  it("picks the gap nearest to the tap", () => {
    expect(caretIndexAt(104, 100, widths)).toBe(0);
    expect(caretIndexAt(106, 100, widths)).toBe(1);
    expect(caretIndexAt(118, 100, widths)).toBe(2);
    expect(caretIndexAt(126, 100, widths)).toBe(3);
  });

  it("goes to the start or end for a tap outside the text", () => {
    expect(caretIndexAt(20, 100, widths)).toBe(0);
    expect(caretIndexAt(300, 100, widths)).toBe(3);
    expect(caretIndexAt(300, 100, [])).toBe(0);
  });
});

describe("isIos", () => {
  afterEach(() => vi.unstubAllGlobals());
  const device = (userAgent: string, maxTouchPoints = 0) => vi.stubGlobal("navigator", { userAgent, maxTouchPoints });

  it("knows iPhones and iPads, including an iPad asking for the desktop site", () => {
    device("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) CriOS/131.0");
    expect(isIos()).toBe(true);
    device("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.1 Safari/605.1.15", 5);
    expect(isIos()).toBe(true);
  });

  it("is false on Android and on a Mac", () => {
    device("Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131.0 Mobile", 5);
    expect(isIos()).toBe(false);
    device("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.1 Safari/605.1.15");
    expect(isIos()).toBe(false);
  });
});
