import { useEffect } from "react";

const FIELDS = "input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable]";
/** A keyboard takes more of the screen than this; a browser bar sliding away takes less. */
const KEYBOARD_MIN_PX = 120;
/** When to look again after the keyboard goes: iPhones can move the page once more during, or after, its slide down. */
const CHECKS_MS = [100, 350, 700, 1200];
const CHECKS_DONE_MS = 1250;

/**
 * iPhones let the page be dragged up while the keyboard is open, and can leave it there once the keyboard closes: the
 * screen stuck too high with an empty block where the keyboard was. While `active`, puts it back as soon as the
 * keyboard is gone:
 * - "start": to where it was when this became active (a pop-up, which holds the page still);
 * - "page": to the end of the page when it is stuck past it (a screen that scrolls). Anywhere else it stays put.
 */
export function useSettleAfterKeyboard(active: boolean, to: "start" | "page" = "start"): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) return;
    const root = document.documentElement;
    const start = window.scrollY;
    let timers: ReturnType<typeof setTimeout>[] = [];
    let wasOpen = false;

    const stopChecks = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const keyboardOpen = () => root.clientHeight - viewport.height * viewport.scale > KEYBOARD_MIN_PX;

    const settle = () => {
      // Moved on to the next field, the keyboard is still up, or zoomed in by hand: leave the page alone.
      if (viewport.scale > 1.01 || keyboardOpen()) return;
      // A field can stay focused with the keyboard gone. One that never had a keyboard (a computer) is just being typed in.
      if (document.activeElement?.matches(FIELDS) && !wasOpen) return;

      // The window can still report the height it had above the keyboard, so take the taller of the two.
      const end = Math.max(0, root.scrollHeight - Math.max(window.innerHeight, root.clientHeight));
      const top = to === "start" ? start : Math.min(window.scrollY, end);
      const moved = Math.abs(window.scrollY - top) > 1;
      // Only when stuck: scrolling to the same place would stop a page that is still gliding.
      if (!moved && viewport.offsetTop <= 1) return;
      // Only the visible part is shifted: a scroll to where the page already is would be ignored, so step aside first.
      if (!moved) window.scrollTo({ top: top > 0 ? top - 1 : 1, behavior: "instant" });
      window.scrollTo({ top, behavior: "instant" });
    };
    const startChecks = () => {
      stopChecks();
      timers = CHECKS_MS.map((ms) => setTimeout(settle, ms));
      // The last check done, a field that is still focused counts as being typed in again.
      timers.push(setTimeout(() => (wasOpen = false), CHECKS_DONE_MS));
    };

    const onResize = () => {
      if (keyboardOpen()) {
        wasOpen = true;
        return;
      }
      settle();
      if (wasOpen) startChecks();
    };

    viewport.addEventListener("resize", onResize);
    document.addEventListener("focusout", startChecks);
    return () => {
      stopChecks();
      viewport.removeEventListener("resize", onResize);
      document.removeEventListener("focusout", startChecks);
    };
  }, [active, to]);
}
