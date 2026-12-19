"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useAssets } from "@/components/common/assets-provider";
import { LegalFooter } from "@/components/common/legal-footer";
import { ArrowLeftIcon } from "@/components/icons";
import { CAMPAIGN } from "@/constants/campaign";
import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/format";
import { haptic } from "@/lib/utils/haptics";
import type { CodeSubmitResult } from "@/types/code";

import { Odometer } from "./odometer";

// The physics pile loads after the celebration opens, keeping it out of the page's first-load JavaScript.
const FoodPile = dynamic(() => import("./food-pile").then((module) => module.FoodPile), { ssr: false });

/** Figma: "Points popped" holds 5.8s, then Smart animates (400ms) to the total, which counts up for 3.2s. */
export const POPPED_MS = 5800;
export const TOTAL_MS = 3200;

const DESKTOP = "(min-width: 768px)";
/** The cap's zoom-in (animate-zoom-in) lasts 0.5s. */
const CAP_LANDS_MS = 500;

export interface PointsPoppedProps {
  result: CodeSubmitResult;
  /** Leaves the celebration. */
  onBack: () => void;
  /** Called once the total has counted up. */
  onDone: () => void;
}

export function PointsPopped({ result, onBack, onDone }: PointsPoppedProps) {
  const copy = CAMPAIGN.codeEntry.popped;
  const [phase, setPhase] = useState<"popped" | "total">("popped");
  const backRef = useRef<HTMLButtonElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    // Desktop shows the page header above the celebration, so bring it into view.
    if (typeof window.matchMedia === "function" && window.matchMedia(DESKTOP).matches) window.scrollTo({ top: 0 });
    backRef.current?.focus();
    // Celebrate as the cap lands (its zoom-in), so it follows the "code accepted" buzz rather than cutting it off.
    const landed = setTimeout(() => haptic("celebrate"), CAP_LANDS_MS);
    const toTotal = setTimeout(() => setPhase("total"), POPPED_MS);
    const finish = setTimeout(() => done.current(), POPPED_MS + TOTAL_MS);
    return () => {
      clearTimeout(landed);
      clearTimeout(toTotal);
      clearTimeout(finish);
    };
  }, []);

  const { bottleCap } = useAssets().code;
  const total = phase === "total";

  // Portalled to <body>: the view wrapper animates with a transform, which would trap a fixed overlay.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="points-popped-title"
      // Desktop (Figma "desktop" 07): the 80px page header stays above the celebration, so start below it.
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-white md:top-20"
    >
      {/* Behind everything, as in Figma's layer order: the food rains in and piles up on the footer. */}
      <FoodPile floorRef={footerRef} />

      <div className="relative z-10 flex h-11 shrink-0 items-center justify-center px-4 mt-[max(6px,env(safe-area-inset-top))] md:sr-only">
        {/* Desktop has no visible back bar (Figma shows the page header instead); it stays for screen readers and keyboards. */}
        <button
          ref={backRef}
          type="button"
          onClick={onBack}
          className="absolute left-4 grid size-11 place-items-center rounded-full text-ink focus-visible:outline-2 focus-visible:outline-ink"
        >
          <ArrowLeftIcon className="size-5" />
          <span className="sr-only">Back</span>
        </button>
        <p
          id="points-popped-title"
          className="text-xs leading-[1.5] font-semibold tracking-[0.06em] text-ink uppercase"
        >
          {copy.title}
        </p>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md flex-1 md:max-w-none">
        {/* The total card (Figma 07b), faded in under the cap as it lands on the card's top edge. */}
        {total && (
          <div
            role="status"
            className="absolute inset-x-5 top-[68px] z-10 mx-auto flex max-w-[353px] animate-[fade-up_400ms_ease-out_both] flex-col items-center gap-2 rounded-[28px] bg-[#f4f4f4] px-5 pt-16 pb-6 md:inset-x-0 md:top-[147px] md:max-w-[530px] md:gap-[13.5px] md:rounded-[42px] md:pt-24 md:pr-[30px] md:pb-9 md:pl-[28.5px]"
          >
            <p className="text-xs leading-[1.5] font-bold text-[#868686] uppercase md:text-lg">{copy.total}</p>
            <Odometer value={result.newBalance} />
            <p className="mt-2 text-2xl leading-[1.2] font-bold tracking-[0.06em] text-black uppercase md:mt-0 md:text-4xl md:leading-[1.2]">
              {copy.unit}
            </p>
          </div>
        )}

        {/*
          One cap for both frames, as Figma's Smart animate (400ms ease-out) moves it: from the centre (340px wide,
          78px under the header) up onto the card (124px, 14px under). 124 / 340 = 186 / 510 = 0.3647 on desktop too.
        */}
        <div
          data-testid="points-cap"
          data-phase={phase}
          className={cn(
            "absolute top-0 left-1/2 z-20 w-[340px] max-w-[calc(100%-40px)] origin-top -translate-x-1/2 transition-[translate,scale] duration-[400ms] ease-out md:w-[510px]",
            total ? "translate-y-[14px] scale-[0.3647] md:translate-y-[66px]" : "translate-y-[78px] md:translate-y-[81px]",
          )}
        >
          <div className="animate-zoom-in">
            {bottleCap ? (
              <Image
                src={bottleCap.src}
                width={bottleCap.width}
                height={bottleCap.height}
                alt=""
                preload
                className="h-auto w-full"
              />
            ) : (
              // Holds the cap's space until its image is in the media library.
              <div aria-hidden="true" className="aspect-[680/613] w-full" />
            )}
            <p
              role={total ? undefined : "status"}
              aria-hidden={total || undefined}
              className={cn(
                "absolute inset-x-0 top-[26%] flex flex-col items-center gap-1 text-white transition-opacity duration-[400ms] ease-out md:top-[28.5%] md:gap-2",
                total && "opacity-0",
              )}
            >
              <span className="text-[3.5rem] leading-[1.2] font-bold">+{formatNumber(result.pointsAdded)}</span>
              <span className="text-xs leading-[1.5] font-semibold tracking-[0.06em] text-white/90 uppercase md:text-lg">
                {copy.added}
              </span>
            </p>
          </div>
        </div>

      </div>

      {/* On top of the pile: the food rests against its top edge and tucks under it. */}
      <div ref={footerRef} className="relative z-20 shrink-0">
        <LegalFooter className="pb-[var(--safe-bottom)] md:hidden" />
        <LegalFooter variant="desktop" className="hidden md:flex" />
      </div>
    </div>,
    document.body,
  );
}
