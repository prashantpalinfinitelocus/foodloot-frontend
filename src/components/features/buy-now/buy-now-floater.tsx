"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";

import Image from "next/image";

import { CloseIcon } from "@/components/icons";
import { BUY_NOW_BOTTLE, BUY_NOW_STORES } from "@/constants/buy-now";
import { trackEvent } from "@/lib/analytics/gtag";
import { currentScreen } from "@/lib/analytics/visit";
import { cn } from "@/lib/utils/cn";

/** How far the pointer moves before a press on the pill becomes a drag (and no longer opens the menu). */
const DRAG_THRESHOLD = 5;
/** The gap kept between the pill and the sticky header when it is dragged up. */
const HEADER_GAP = 12;
/** The outer ring's radius plus a badge's half width, at 393px wide: how far the menu reaches from the close button. */
const MENU_REACH = 150 + 24;

/** Where the pill can't go above: the bottom of the sticky header, plus a gap. */
function topLimit(): number {
  return (document.querySelector("header")?.getBoundingClientRect().bottom ?? 0) + HEADER_GAP;
}

/**
 * The floating "Buy now" (Figma "05 · Home · Buy now CTA" and "radial (open)", phone and desktop): a black pill with
 * the Coke bottle that, like the Sprite site's, can be dragged up and down and opens a radial menu of online stores.
 * The menu dims the page; the close button, a tap on the dimmed page, Escape or going to another page (`page`, any key
 * naming the current one) closes it. Each store opens in a new tab. Where it was dragged to stays from page to page.
 */
export function BuyNowFloater({ page, isLoggedIn = false }: { page?: string; isLoggedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState(page);
  if (openedOn !== page) {
    setOpenedOn(page);
    setOpen(false);
  }
  // Moved by dragging: how far above its resting place the pill sits (0 or less).
  const [offset, setOffset] = useState(0);
  // Fans the menu downwards when the pill has been dragged too close to the header for it to open upwards.
  const [downwards, setDownwards] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ pointer: number; startY: number; startOffset: number; min: number; moved: boolean } | null>(
    null,
  );
  const dragged = useRef(false);
  const menuId = useId();

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) pillRef.current?.focus({ preventScroll: true });
  }, []);

  const openMenu = () => {
    trackEvent("buy_now_click", { source_screen: currentScreen(), is_logged_in: isLoggedIn });
    const rect = rootRef.current?.getBoundingClientRect();
    const scale = window.matchMedia?.("(min-width: 768px)").matches ? 1.25 : 1;
    setDownwards(rect ? rect.top + rect.height / 2 - MENU_REACH * scale < topLimit() : false);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  // A shorter window (a phone turned, a desktop window resized) mustn't leave a dragged pill under the header.
  useEffect(() => {
    const onResize = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      const over = topLimit() - rect.top;
      if (over > 0) setOffset((current) => Math.min(0, current + over));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (event.button !== 0) return;
    const rect = rootRef.current?.getBoundingClientRect();
    const restingTop = (rect?.top ?? 0) - offset;
    drag.current = {
      pointer: event.pointerId,
      startY: event.clientY,
      startOffset: offset,
      min: Math.min(0, topLimit() - restingTop),
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const delta = event.clientY - current.startY;
    if (!current.moved && Math.abs(delta) < DRAG_THRESHOLD) return;
    current.moved = true;
    setOffset(Math.min(0, Math.max(current.min, current.startOffset + delta)));
  };

  const onPointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    dragged.current = current.moved;
    drag.current = null;
  };

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="buy-now-scrim"
        onClick={() => close(false)}
        className={cn(
          "fixed inset-0 z-50 bg-[#111]/50 transition-[opacity,visibility] duration-300",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      />

      <div
        ref={rootRef}
        className={cn(
          "fixed right-5 bottom-[calc(143px+var(--safe-bottom))] h-11 w-[146px] [--bn-s:1]",
          "md:right-[max(24px,calc(50%-560px))] md:bottom-[105px] md:h-[55px] md:w-[182px] md:[--bn-s:1.25]",
          // Desktop: level with the floating nav (see BottomNav), or above it in windows too narrow for both.
          "dlow:bottom-[81px] dnarrow:bottom-[200px]",
          open ? "z-50" : "z-30",
        )}
        style={{ transform: `translateY(${offset}px)` }}
      >
        <button
          ref={pillRef}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-hidden={open || undefined}
          tabIndex={open ? -1 : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClick={() => {
            if (dragged.current) {
              dragged.current = false;
              return;
            }
            openMenu();
          }}
          className={cn(
            "flex size-full cursor-grab touch-none items-center gap-2.5 rounded-full bg-black pr-5 pl-1 select-none active:cursor-grabbing",
            "shadow-[0_4px_0_#ff000b,0_12px_24px_rgba(0,0,0,0.22),0_6px_6px_rgba(0,0,0,0.25)]",
            "md:gap-[12.5px] md:pr-[25px] md:pl-[5px] md:shadow-[0_5px_0_#ff000b,0_15px_30px_rgba(0,0,0,0.22),0_7.5px_7.5px_rgba(0,0,0,0.25)]",
            "transition-[opacity,scale] duration-200 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ink",
            open && "pointer-events-none scale-75 opacity-0",
          )}
        >
          <span aria-hidden="true" className="relative size-11 shrink-0 md:size-[55px]">
            <span className="absolute top-[2px] -left-px size-10 rounded-full bg-white md:top-[3px] md:size-[50px]" />
            <Image
              src={BUY_NOW_BOTTLE.src}
              width={BUY_NOW_BOTTLE.width}
              height={BUY_NOW_BOTTLE.height}
              alt=""
              unoptimized
              draggable={false}
              className="pointer-events-none absolute top-[-9px] left-[3px] h-[61px] w-8 max-w-none md:top-[-11px] md:left-[4px] md:h-[76px] md:w-10"
            />
          </span>
          <span className="text-xs leading-[1.2] font-bold tracking-[0.03em] whitespace-nowrap text-white uppercase md:text-[15px]">
            Buy now
          </span>
        </button>

        {/* The menu's centre: the close button, where the pill's right end was (Figma: 4px further out on phones, 5px higher). */}
        <div className="absolute top-[calc(50%-5px)] right-[20px] size-0 md:top-[calc(50%-6px)] md:right-[30px]">
          <ul
            id={menuId}
            aria-label="Buy Coca-Cola online"
            inert={!open}
            className={cn("absolute top-0 left-0", !open && "invisible")}
          >
            {BUY_NOW_STORES.map((store, index) => {
              const radians = (store.angle * Math.PI) / 180;
              const x = Math.round(store.radius * Math.cos(radians) * 10) / 10;
              const y = Math.round(-store.radius * Math.sin(radians) * (downwards ? -1 : 1) * 10) / 10;
              return (
                <li
                  key={store.id}
                  className={cn(
                    "absolute top-0 left-0 transition-[translate,scale,opacity] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                    open
                      ? "translate-x-[calc(-50%+var(--bn-x)*var(--bn-s))] translate-y-[calc(-50%+var(--bn-y)*var(--bn-s))] scale-100 opacity-100"
                      : "-translate-x-1/2 -translate-y-1/2 scale-40 opacity-0",
                  )}
                  style={
                    {
                      "--bn-x": `${x}px`,
                      "--bn-y": `${y}px`,
                      transitionDelay: open ? `${index * 35}ms` : "0ms",
                    } as CSSProperties
                  }
                >
                  <a
                    href={store.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      trackEvent("buy_now_store_click", {
                        store: store.id,
                        source_screen: currentScreen(),
                        outbound_url: store.href,
                      });
                      close(false);
                    }}
                    className={cn(
                      "block size-12 rounded-full bg-white p-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.18)] transition-transform hover:scale-105",
                      "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white",
                      "md:size-[60px] md:p-[2.5px] md:shadow-[0_5px_15px_rgba(0,0,0,0.18)]",
                    )}
                  >
                    <Image
                      src={store.logo}
                      width={132}
                      height={132}
                      alt={`Buy on ${store.name}`}
                      unoptimized
                      className="size-11 rounded-full shadow-[0_4px_4px_rgba(0,0,0,0.25)] md:size-[55px]"
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          <button
            ref={closeRef}
            type="button"
            aria-label="Close buy now"
            aria-expanded={open}
            aria-controls={menuId}
            inert={!open}
            onClick={() => {
              trackEvent("buy_now_closed", { source_screen: currentScreen() });
              close(true);
            }}
            className={cn(
              "absolute top-0 left-0 flex size-12 -translate-1/2 items-center justify-center rounded-full bg-[#f40009] text-white",
              "shadow-[0_6px_16px_rgba(0,0,0,0.2)] transition-[opacity,scale,rotate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white",
              "md:size-[60px] md:shadow-[0_7.5px_20px_rgba(0,0,0,0.2)]",
              open ? "scale-100 rotate-0 opacity-100" : "pointer-events-none scale-50 -rotate-90 opacity-0",
            )}
          >
            {/* The X is 14px of the 24px icon: 14px on phones, 18px on desktop (Figma). */}
            <CloseIcon strokeWidth={2.5} className="size-6 md:size-[31px]" />
          </button>
        </div>
      </div>
    </>
  );
}
