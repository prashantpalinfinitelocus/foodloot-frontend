"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

/** How far the finger must pull (after resistance) to refresh, and how far the circle can travel. */
export const PULL = { threshold: 70, max: 110, resistance: 0.5 } as const;
const PHONES = "(max-width: 767px) and (pointer: coarse)";
/** The ring's length (r = 9). */
const RING = 2 * Math.PI * 9;

/**
 * A pull here is not a refresh: the page isn't at its top, a pop-up or the keyboard is open, or the finger is on
 * something fixed (bottom bar, Buy now, a full-screen celebration) or inside a list that is itself scrolled.
 */
const popupOpen = (): boolean => document.body.style.overflow === "hidden" || document.querySelector("dialog[open]") !== null;

function pullBlocked(target: EventTarget | null): boolean {
  if (window.scrollY > 0 || popupOpen()) return true;
  if (document.activeElement?.matches("input, textarea, select, [contenteditable]")) return true;
  for (let node = target instanceof Element ? target : null; node && node !== document.body; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.position === "fixed" || style.touchAction === "none") return true;
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollTop > 0) return true;
  }
  return false;
}

/**
 * Phones: pulling down from the top of the page brings down a circle; let go past the mark and the page reloads, as
 * the browser's own pull-to-refresh does (turned off by `overscroll-behavior: none`, which keeps the page still).
 */
export function PullToRefresh({ onRefresh = () => window.location.reload() }: { onRefresh?: () => void }) {
  const circle = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!window.matchMedia?.(PHONES).matches) return;
    let start: { x: number; y: number } | null = null;
    let pull = 0;
    let busy = false;

    // Straight on the elements, not through React state: it follows the finger on every frame.
    const draw = (distance: number, settle: boolean) => {
      const box = circle.current;
      if (!box) return;
      box.style.transition = settle ? "transform 200ms ease-out, opacity 200ms ease-out" : "none";
      box.style.transform = `translateY(${distance}px)`;
      box.style.opacity = String(Math.min(1, distance / (PULL.threshold * 0.6)));
      // The ring fills as the pull nears the mark, and turns with it.
      const filled = Math.min(1, distance / PULL.threshold);
      ring.current?.setAttribute("stroke-dashoffset", String(RING * (1 - filled * 0.8)));
      ring.current?.setAttribute("transform", `rotate(${distance * 3 - 90} 12 12)`);
    };

    const onStart = (event: TouchEvent) => {
      start = null;
      pull = 0;
      const touch = event.touches[0];
      if (busy || event.touches.length !== 1 || !touch || pullBlocked(event.target)) return;
      start = { x: touch.clientX, y: touch.clientY };
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!start || !touch) return;
      const down = touch.clientY - start.y;
      const across = touch.clientX - start.x;
      if (pull === 0 && (down <= 0 || Math.abs(across) > down)) {
        // An upward or sideways swipe: a scroll, not a pull.
        if (down < -8 || Math.abs(across) > 8) start = null;
        return;
      }
      if (window.scrollY > 0) {
        start = null;
        draw(0, true);
        return;
      }
      pull = Math.min(PULL.max, down * PULL.resistance);
      draw(pull, false);
    };
    const onEnd = () => {
      if (!start) return;
      start = null;
      // A pop-up that opened during the pull (the landing's log-in opens by itself) wins over the refresh.
      if (pull >= PULL.threshold && !popupOpen()) {
        busy = true;
        setRefreshing(true);
        draw(PULL.threshold, true);
        onRefresh();
      } else {
        draw(0, true);
      }
      pull = 0;
    };
    const onCancel = () => {
      start = null;
      pull = 0;
      draw(0, true);
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onCancel);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onCancel);
    };
  }, [onRefresh]);

  return (
    <>
      <div
        ref={circle}
        aria-hidden="true"
        data-testid="pull-to-refresh"
        className="pointer-events-none fixed top-[calc(env(safe-area-inset-top,0px)-44px)] left-1/2 z-[70] grid size-10 -translate-x-1/2 place-items-center rounded-full bg-white opacity-0 shadow-[0_2px_10px_rgb(0_0_0/0.25)] md:hidden"
      >
        <svg viewBox="0 0 24 24" className={cn("size-6", refreshing && "animate-spin")}>
          <circle
            ref={ring}
            cx="12"
            cy="12"
            r="9"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING}
            className="stroke-brand"
          />
        </svg>
      </div>
      <span role="status" className="sr-only">
        {refreshing ? "Refreshing" : ""}
      </span>
    </>
  );
}
