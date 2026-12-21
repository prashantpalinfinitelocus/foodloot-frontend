import { useEffect, type RefObject } from "react";

import { caretIndexAt, isIos } from "@/lib/utils/caret";

/** A press longer than this, or a finger that moved, is iOS's own (magnifier, select, paste): left to it. */
const LONG_PRESS_MS = 400;
const MOVE_PX = 10;

const px = (value: string): number => Number.parseFloat(value) || 0;

/** Where each character of the field's text is drawn, from its own font. Null when the browser can't measure. */
function layout(input: HTMLInputElement): { start: number; widths: number[] } | null {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return null;
  const style = getComputedStyle(input);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const spacing = px(style.letterSpacing);
  const widths = [...input.value].map((character) => context.measureText(character).width + spacing);
  const box = input.getBoundingClientRect();
  const padLeft = px(style.paddingLeft) + px(style.borderLeftWidth);
  const room = input.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
  const text = widths.reduce((sum, width) => sum + width, 0);
  const centred = style.textAlign === "center" && text < room ? (room - text) / 2 : 0;
  return { start: box.left + padLeft + centred - input.scrollLeft, widths };
}

/**
 * iOS treats a code as one word, and a tap in a word only puts the cursor at its start or end (or selects it all), so a
 * letter in the middle can't be fixed. On iPhones and iPads a quick tap puts the cursor where the finger was instead.
 */
export function useIosTapCaret(ref: RefObject<HTMLInputElement | null>): void {
  useEffect(() => {
    const input = ref.current;
    if (!input || !isIos()) return;
    let press: { x: number; y: number; at: number } | null = null;

    const onStart = (event: TouchEvent) => {
      const touch = event.touches.length === 1 ? event.touches[0] : undefined;
      press = touch ? { x: touch.clientX, y: touch.clientY, at: event.timeStamp } : null;
    };
    const onEnd = (event: TouchEvent) => {
      const start = press;
      press = null;
      const touch = event.changedTouches[0];
      if (!start || !touch || !input.value || input.disabled || input.readOnly) return;
      if (event.timeStamp - start.at > LONG_PRESS_MS || Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > MOVE_PX) return;
      const text = layout(input);
      if (!text) return;
      // Instead of iOS's own word handling; focusing here, inside the tap, still opens the keyboard.
      event.preventDefault();
      const index = caretIndexAt(touch.clientX, text.start, text.widths);
      if (document.activeElement !== input) input.focus();
      input.setSelectionRange(index, index);
    };

    input.addEventListener("touchstart", onStart, { passive: true });
    input.addEventListener("touchend", onEnd, { passive: false });
    return () => {
      input.removeEventListener("touchstart", onStart);
      input.removeEventListener("touchend", onEnd);
    };
  }, [ref]);
}
