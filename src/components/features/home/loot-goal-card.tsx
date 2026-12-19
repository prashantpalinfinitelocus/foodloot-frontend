"use client";

import Image, { getImageProps } from "next/image";
import type { CSSProperties, ReactNode } from "react";

import { useAssets } from "@/components/common/assets-provider";
import { cn } from "@/lib/utils/cn";
import { formatRupees } from "@/lib/utils/format";

import type { AssetSource } from "@/constants/assets";

export interface LootGoalCardProps {
  amount: number;
  label: string;
  caption: string;
  footnote: ReactNode;
  /** How full the glass is, 0..1. Omit for an empty glass. */
  pour?: number;
  /** Pours the cola in (a code was just added) instead of showing the glass already filled. */
  animatePour?: boolean;
  action?: ReactNode;
  className?: string;
}

/**
 * Figma "Loot card · glass level": #f40009 → #5e1e1e between handles at (46%, 32%) and (-13%, 111%) of the card.
 * (the third handle sets the slant of its colour bands). Those handles are relative to the card's box, so the CSS
 * angle follows its shape: 234° on the 353×184 phone card, 211° on the 1120×254 desktop card, both from 48% to
 * 112.5% (the dark end lies past the corner, so the card never turns fully dark).
 */
const CARD_BG =
  "bg-[linear-gradient(234deg,#f40009_48%,#5e1e1e_112.5%)] md:bg-[linear-gradient(211deg,#f40009_48%,#5e1e1e_112.5%)]";
const COLA = "linear-gradient(90deg, #7f2b0f 20%, #2b0a05 50%, #7f2b0f 80%)";
const FOAM = "linear-gradient(180deg, #f4e5c6 0%, #d6ad77 100%)";
const BUBBLE = "#f5e6cfcc";

/** Bottom and height of the glass's inside, as % of the glass photo (from the design's mask). */
const BASE = 88;
const INSIDE = 75;

/** Where the glass photo sits in the card; the bottle layer uses the same box so the two line up. */
const GLASS_BOX = cn(
  "absolute top-[-1px] right-[6px] h-[188px] w-[125px] short:h-[176px] short:w-[117px] xshort:h-[168px] xshort:w-[112px] tall:top-[-2px] tall:h-[212px] tall:w-[141px] sm:top-[2px] sm:right-3 sm:h-[204px] sm:w-[136px]",
  // Desktop (Figma "desktop" 05b): a 156x235 glass, 48px in from the card's right edge.
  "md:top-[11px] md:right-12 md:h-[235px] md:w-[156px]",
);

/**
 * The glass photo as a CSS mask, so the cola only shows inside the glass. Browsers fetch mask images with CORS,
 * so it goes through the app's image optimizer (same origin) rather than straight from the media library.
 */
function glassMask(glass: AssetSource): CSSProperties {
  const { src } = getImageProps({ src: glass.src, width: glass.width, height: glass.height, alt: "" }).props;
  return {
    maskImage: `url("${src}")`,
    WebkitMaskImage: `url("${src}")`,
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  };
}

function ColaPour({ level, glass, animate }: { level: number; glass: AssetSource; animate: boolean }) {
  const fill = Math.min(1, Math.max(0, level)) * INSIDE;
  return (
    <div aria-hidden="true" data-testid="cola-pour" className="absolute inset-0">
      <div className="absolute inset-0 mix-blend-multiply" style={glassMask(glass)}>
        <div className="absolute inset-x-0" style={{ bottom: `${100 - BASE}%`, height: `${fill}%` }}>
          {/* Anchored to the bottom so the animated height rises from the base of the glass. */}
          <div className={cn("absolute inset-x-0 bottom-0", animate ? "animate-pour-fill" : "h-full")} style={{ background: COLA }}>
            <span className="absolute inset-x-0 -top-[4px] h-[8px]" style={{ background: FOAM }} />
            {[38, 50, 60].map((left, index) => (
              <span
                key={left}
                className="absolute size-[3px] rounded-full"
                style={{ left: `${left}%`, bottom: `${20 + index * 22}%`, background: BUBBLE }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* The stream's length shrinks in step with pour-fill, so its tip stays on the rising surface
          (it starts at the bottom of the glass and ends just inside the foam). */}
      {animate && <span
        className="absolute top-[11%] left-[60%] w-[5px] -translate-x-1/2 animate-pour-stream-length"
        style={{ "--stream-from": `${BASE - 11}%`, "--stream-to": `${BASE - 11 - fill + 2}%` } as CSSProperties}
      >
        <span className="absolute inset-0 origin-top animate-pour-stream rounded-full" style={{ background: COLA }} />
      </span>}
    </div>
  );
}

/** The tilting bottle. Rendered outside the card's clip so it can rise above the card while it pours. */
function PourBottle() {
  const { bottle } = useAssets();
  if (!bottle) return null;
  // Same left as the stream (60% across the glass), so the mouth sits right above it.
  return (
    <span className="absolute top-[8%] left-[60%] -translate-x-1/2">
      <Image
        src={bottle.src}
        width={bottle.width}
        height={bottle.height}
        alt=""
        className="h-36 w-auto max-w-none origin-top animate-pour-bottle tall:h-40 md:h-45"
      />
    </span>
  );
}

export function LootGoalCard({
  amount,
  label,
  caption,
  footnote,
  pour,
  animatePour = false,
  action,
  className,
}: LootGoalCardProps) {
  const { lootGlass } = useAssets().home;
  // No glass to pour into until its image is in the media library.
  const pouring = pour !== undefined && pour > 0 && lootGlass !== null;
  return (
    <article
      className={cn(
        CARD_BG,
        "relative h-[184px] rounded-2xl short:h-[172px] xshort:h-[164px] tall:h-[208px] sm:h-52 md:h-[254px] md:rounded-[20px]",
        className,
      )}
    >
      {/* Clipped to the card: the grey circle, the glass and the cola. The bottle sits outside this clip. */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit]">
        {/* Desktop: the light stage is a 1181x525 ellipse whose left edge sits behind the glass. */}
        <span className="absolute top-1/2 right-[-271px] size-[420px] -translate-y-1/2 rounded-full bg-[#f4f4f4] md:top-[calc(50%-11.5px)] md:right-[-851px] md:h-[525px] md:w-[1181px] md:rounded-[50%]" />
        <div className={GLASS_BOX}>
          {lootGlass && (
            <>
              <Image
                src={lootGlass.src}
                width={lootGlass.width}
                height={lootGlass.height}
                alt=""
                className="absolute inset-0 size-full"
                preload
              />
              {pouring && <ColaPour level={pour} glass={lootGlass} animate={animatePour} />}
            </>
          )}
        </div>
      </div>

      <div className="relative z-10 flex h-full max-w-[60%] flex-col justify-center gap-3 pl-4 min-[380px]:pl-5 md:max-w-none md:w-fit md:gap-[15px] md:pl-9">
        <span className="self-start rounded-full border border-brand bg-white px-3 py-1.5 text-[0.625rem] leading-[1.5] font-semibold tracking-[0.14em] text-brand uppercase md:border-[1.25px] md:px-[15px] md:py-[7.5px] md:text-xs">
          {label}
        </span>
        <div className="flex h-[108px] flex-col justify-between tall:h-[124px] md:h-[135px]">
          <div className="flex flex-col gap-1 md:gap-[5px]">
            <p className="text-[2rem] leading-[1.2] font-bold text-white tall:text-[2.25rem] md:text-[1.75rem]">{formatRupees(amount)}*</p>
            <p className="max-w-[7.5rem] text-xs leading-[1.5] font-medium text-white md:max-w-[8.5rem] md:text-sm">{caption}</p>
          </div>
          <p className="text-[0.5rem] leading-[1.5] font-medium text-white md:text-[0.625rem]">{footnote}</p>
        </div>
      </div>

      {action}
      {pouring && animatePour && (
        <div aria-hidden="true" className={cn(GLASS_BOX, "pointer-events-none z-30")}>
          <PourBottle />
        </div>
      )}
    </article>
  );
}
