import { render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useIosTapCaret } from "./use-ios-tap-caret";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 CriOS/131.0 Mobile/15E148";

function Field({ disabled = false }: { disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useIosTapCaret(ref);
  return <input ref={ref} aria-label="Code" defaultValue="QIJSHH" disabled={disabled} />;
}

/** Each character 10px wide; the field's text starts at x = 0. */
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    font: "",
    measureText: (text: string) => ({ width: text.length * 10 }),
  } as unknown as CanvasRenderingContext2D);
});

afterEach(() => vi.restoreAllMocks());

function tap(target: HTMLElement, x: number, { heldMs = 50, movedPx = 0 } = {}) {
  const touch = (clientX: number) => ({ identifier: 1, target, clientX, clientY: 10 }) as unknown as Touch;
  const start = new TouchEvent("touchstart", { touches: [touch(x)], changedTouches: [touch(x)], bubbles: true });
  Object.defineProperty(start, "timeStamp", { value: 1000 });
  target.dispatchEvent(start);
  const end = new TouchEvent("touchend", { touches: [], changedTouches: [touch(x + movedPx)], bubbles: true, cancelable: true });
  Object.defineProperty(end, "timeStamp", { value: 1000 + heldMs });
  target.dispatchEvent(end);
  return end;
}

describe("useIosTapCaret", () => {
  describe("on an iPhone", () => {
    beforeEach(() => vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPHONE));

    it("puts the cursor between the letters that were tapped, focusing the field", () => {
      render(<Field />);
      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Code" });

      const end = tap(input, 31);

      expect(end.defaultPrevented).toBe(true);
      expect(input).toHaveFocus();
      expect([input.selectionStart, input.selectionEnd]).toEqual([3, 3]);
    });

    it("leaves a long press and a drag to iOS (magnifier, select, paste)", () => {
      render(<Field />);
      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Code" });

      expect(tap(input, 31, { heldMs: 600 }).defaultPrevented).toBe(false);
      expect(tap(input, 31, { movedPx: 30 }).defaultPrevented).toBe(false);
    });

    it("does nothing on a field that is turned off", () => {
      render(<Field disabled />);
      expect(tap(screen.getByRole("textbox", { name: "Code" }), 31).defaultPrevented).toBe(false);
    });
  });

  it("leaves other phones and computers alone", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131.0 Mobile");
    render(<Field />);

    expect(tap(screen.getByRole("textbox", { name: "Code" }), 31).defaultPrevented).toBe(false);
  });
});
