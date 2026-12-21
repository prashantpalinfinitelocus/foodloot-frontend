import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSettleAfterKeyboard } from "./use-settle-after-keyboard";

const scrollTo = vi.fn();
let viewport: EventTarget & { scale: number; height: number; offsetTop: number };
let field: HTMLInputElement;

beforeEach(() => {
  vi.useFakeTimers();
  scrollTo.mockReset();
  viewport = Object.assign(new EventTarget(), { scale: 1, height: 600, offsetTop: 0 });
  vi.stubGlobal("visualViewport", viewport);
  vi.stubGlobal("scrollTo", scrollTo);
  vi.stubGlobal("scrollY", 40);
  Object.defineProperty(document.documentElement, "clientHeight", { value: 600, configurable: true });
  field = document.body.appendChild(document.createElement("input"));
  field.focus();
});

afterEach(() => {
  field.remove();
  Reflect.deleteProperty(document.documentElement, "clientHeight");
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** The phone's keyboard: the visible part of the screen shrinks, then grows back. */
const keyboard = (open: boolean) => {
  viewport.height = open ? 300 : 600;
  viewport.dispatchEvent(new Event("resize"));
};

describe("useSettleAfterKeyboard", () => {
  it("puts the page back where it was when the keyboard closes", () => {
    renderHook(() => useSettleAfterKeyboard(true));
    vi.stubGlobal("scrollY", 160);

    field.blur();
    viewport.dispatchEvent(new Event("resize"));

    expect(scrollTo).toHaveBeenCalledWith({ top: 40, behavior: "instant" });
  });

  it("also does so after the keyboard's slide when the screen reports no resize", () => {
    renderHook(() => useSettleAfterKeyboard(true));
    vi.stubGlobal("scrollY", 160);

    field.blur();
    expect(scrollTo).not.toHaveBeenCalled();
    vi.runAllTimers();

    expect(scrollTo).toHaveBeenCalledWith({ top: 40, behavior: "instant" });
  });

  it("leaves the page alone while the keyboard opens or the next field takes over", () => {
    const next = document.body.appendChild(document.createElement("input"));
    renderHook(() => useSettleAfterKeyboard(true));
    vi.stubGlobal("scrollY", 160);

    keyboard(true);
    next.focus();
    vi.runAllTimers();

    expect(scrollTo).not.toHaveBeenCalled();
    next.remove();
  });

  it("puts it back again when the phone moves the page once more after the slide", () => {
    renderHook(() => useSettleAfterKeyboard(true));
    keyboard(true);
    field.blur();
    keyboard(false);
    vi.advanceTimersByTime(400);
    scrollTo.mockClear();

    vi.stubGlobal("scrollY", 160);
    vi.runAllTimers();

    expect(scrollTo).toHaveBeenCalledWith({ top: 40, behavior: "instant" });
  });

  it("does so when the keyboard closes but the field keeps its focus", () => {
    renderHook(() => useSettleAfterKeyboard(true));
    keyboard(true);
    vi.stubGlobal("scrollY", 160);
    expect(scrollTo).not.toHaveBeenCalled();

    keyboard(false);

    expect(scrollTo).toHaveBeenCalledWith({ top: 40, behavior: "instant" });
  });

  it("brings back a screen of which only the visible part is shifted", () => {
    renderHook(() => useSettleAfterKeyboard(true));
    keyboard(true);
    field.blur();
    viewport.offsetTop = 110;
    keyboard(false);

    // A step aside first: a scroll to the same place would do nothing.
    expect(scrollTo.mock.calls).toEqual([[{ top: 39, behavior: "instant" }], [{ top: 40, behavior: "instant" }]]);
  });

  it("leaves a field typed in without an on-screen keyboard alone", () => {
    renderHook(() => useSettleAfterKeyboard(true));
    vi.stubGlobal("scrollY", 160);

    viewport.dispatchEvent(new Event("resize"));
    vi.runAllTimers();

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("leaves a page the user zoomed into alone", () => {
    renderHook(() => useSettleAfterKeyboard(true));
    vi.stubGlobal("scrollY", 160);
    viewport.scale = 2;

    field.blur();
    vi.runAllTimers();

    expect(scrollTo).not.toHaveBeenCalled();
  });

  describe("on a screen that scrolls", () => {
    beforeEach(() => {
      vi.stubGlobal("innerHeight", 600);
      Object.defineProperty(document.documentElement, "scrollHeight", { value: 700, configurable: true });
    });
    afterEach(() => Reflect.deleteProperty(document.documentElement, "scrollHeight"));

    it("brings a page stuck past its end back to the end", () => {
      renderHook(() => useSettleAfterKeyboard(true, "page"));
      vi.stubGlobal("scrollY", 260);

      field.blur();
      viewport.dispatchEvent(new Event("resize"));

      expect(scrollTo).toHaveBeenCalledWith({ top: 100, behavior: "instant" });
    });

    it("finds the end while the window still reports its height above the keyboard", () => {
      renderHook(() => useSettleAfterKeyboard(true, "page"));
      vi.stubGlobal("innerHeight", 300);
      vi.stubGlobal("scrollY", 260);

      field.blur();
      vi.runAllTimers();

      expect(scrollTo).toHaveBeenCalledWith({ top: 100, behavior: "instant" });
    });

    it("keeps the place the user scrolled to", () => {
      renderHook(() => useSettleAfterKeyboard(true, "page"));
      vi.stubGlobal("scrollY", 90);

      field.blur();
      viewport.dispatchEvent(new Event("resize"));
      vi.runAllTimers();

      expect(scrollTo).not.toHaveBeenCalled();
    });
  });

  it("does nothing when inactive or once closed", () => {
    const { rerender } = renderHook(({ active }) => useSettleAfterKeyboard(active), { initialProps: { active: false } });
    field.blur();
    vi.runAllTimers();
    field.focus();

    rerender({ active: true });
    vi.stubGlobal("scrollY", 160);
    field.blur();
    rerender({ active: false });
    vi.runAllTimers();

    expect(scrollTo).not.toHaveBeenCalled();
  });
});
