import Image from "next/image";
import type { CSSProperties } from "react";

import { LandingAnalytics } from "@/components/common/analytics/landing-analytics";
import { FoodLootWordmark } from "@/components/common/brand/food-loot-wordmark";
import { WaveDivider } from "@/components/common/brand/wave-divider";
import { LegalFooter } from "@/components/common/legal-footer";
import { LoginButton } from "@/components/features/auth/login-button";
import { isSvgImage } from "@/lib/media/image-format";
import { cn } from "@/lib/utils/cn";

import { LandingHeroStyles, heroClass } from "./landing-hero-styles";
import {
  DESKTOP_UNIT,
  LANDING_BACKGROUND,
  LANDING_BUBBLES,
  LANDING_INTRO,
  LANDING_BUBBLE_SIZE,
  type LandingImages,
  PLACED,
  STAGE_WIDTH,
  placeVars,
} from "./landing-stage";

/** The Figma prototype moves from the landing to the log-in pop-up after 2.5 s. */
export const LOGIN_AUTO_OPEN_MS = 2500;

/**
 * The pop-up brings its own bubbles, so the landing's step back while it is open. Figma dissolves the landing
 * into the pop-up (350ms ease-out), so they fade out on the same timing.
 */
const WHILE_DIALOG_OPEN_HIDE =
  "transition-opacity duration-350 ease-out [body:has(dialog[open])_&]:opacity-0 md:[body:has(dialog[open])_&]:opacity-100";

const BOTTLE = { x: 67, y: 283, w: 260, h: 758 };
/** Desktop (D-00, 4328:6420): the bottle stands bottom-right and runs off the bottom of the screen. */
const DESKTOP_BOTTLE = { x: 800, y: 296, w: 390, h: 1136 };

const WORDMARK = { x: 99, y: 80, w: 196 };
/** Desktop: the wordmark sits on the left, on the content column. */
const DESKTOP_WORDMARK = { x: 151, y: 117, w: 330 };

/**
 * Behind the desktop pop-up (D-01, 4328:6487) the landing stays put but the wordmark rises 51px and the bottle
 * settles a little smaller (390 → 325 wide), keeping its top-centre near where it was.
 */
const DESKTOP_WHILE_DIALOG_OPEN = {
  wordmark: "md:[body:has(dialog[open])_&]:translate-y-[calc(var(--du)*-51)]",
  bottle:
    "md:[body:has(dialog[open])_&]:translate-x-[calc(var(--du)*15.5)] md:[body:has(dialog[open])_&]:translate-y-[calc(var(--du)*-12)] md:[body:has(dialog[open])_&]:scale-[0.8333]",
};

const stageVars = {
  "--u": `calc(min(100vw, 440px) / ${STAGE_WIDTH})`,
  "--du": DESKTOP_UNIT,
} as CSSProperties;

export type { LandingImages };

/**
 * The open bottle (its cap, already popped off, is a separate file) and the food bubbles all come from the media
 * library. Until a file is uploaded its slot stays empty.
 */
export function LandingScreen({ images }: { images?: Partial<LandingImages> }) {
  const bottle = images?.bottle ?? null;
  const cap = images?.cap ?? null;
  return (
    // Desktop: one 1440 × 900 composition filling the screen, with the legal line laid over its foot.
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#1b1b1b] text-white md:relative md:h-dvh" style={stageVars} data-dark-page>
      <LandingAnalytics />
      <LandingHeroStyles />
      <main className="relative isolate flex-1 overflow-hidden" style={{ background: LANDING_BACKGROUND }}>

        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-1/2 -z-10 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(244_0_9/0.34),rgb(244_0_9/0.12)_55%,transparent)]",
            // The 393x852 frames include the 52px status bar, which a browser keeps outside the page: mobile art sits 52 units higher.
            "top-[calc(var(--u)*28)] size-[calc(var(--u)*560)]",
            // Desktop: a 1120px glow centred behind the bottle, 290px right of the frame's centre.
            "md:top-[calc(var(--du)*-140)] md:ml-[calc(var(--du)*290)] md:size-[calc(var(--du)*1120)]",
          )}
        />

        <WaveDivider
          variant="ribbon"
          className={cn(
            heroClass.band,
            "pointer-events-none absolute inset-x-0 top-[calc(var(--u)*429)] h-[calc(var(--u)*109)] md:top-[calc(var(--du)*508)] md:h-[calc(var(--du)*174)]",
          )}
        />

        <div className="relative top-[calc(var(--u)*-52)] mx-auto h-full w-[calc(var(--u)*393)] md:top-0 md:w-[calc(var(--du)*1440)]">
          <FoodLootWordmark
            asHeading
            preload
            tone="light"
            className={cn(
              PLACED,
              "animate-fade-up md:transition-[translate] md:duration-350 md:ease-out",
              DESKTOP_WHILE_DIALOG_OPEN.wordmark,
            )}
            style={{ ...placeVars(WORDMARK, DESKTOP_WORDMARK), animationDelay: `${LANDING_INTRO.logoDelayMs}ms` }}
          />

          <ul aria-hidden="true" className={WHILE_DIALOG_OPEN_HIDE}>
            {LANDING_BUBBLES.map((bubble) => {
              const art = images?.[bubble.asset] ?? null;
              return (
                <li
                  key={bubble.name}
                  className={cn(heroClass.bubble, PLACED)}
                  style={{
                    ...placeVars(
                      { x: bubble.x, y: bubble.y, w: LANDING_BUBBLE_SIZE, h: LANDING_BUBBLE_SIZE },
                      { x: bubble.desktop.x, y: bubble.desktop.y, w: bubble.desktop.size, h: bubble.desktop.size },
                    ),
                    ["--bubble-delay" as string]: `${bubble.delayMs}ms`,
                  }}
                >
                  {art && (
                    <Image
                      src={art.src}
                      width={art.width}
                      height={art.height}
                      alt=""
                      // Vectors are sent as they are: the image optimizer doesn't rasterise SVG.
                      unoptimized={isSvgImage(art.src)}
                      className="size-full select-none"
                    />
                  )}
                </li>
              );
            })}
          </ul>

          <div
            aria-hidden="true"
            className={cn(
              heroClass.rise,
              PLACED,
              "origin-top drop-shadow-[0_19px_19px_rgb(11_11_11/0.45)] transition-[scale,translate] duration-500 ease-out",
              "md:drop-shadow-[0_28px_28px_rgb(11_11_11/0.45)]",
              // Behind the log-in pop-up the bottle settles into the larger "end state" (Figma 1951:44456).
              "[body:has(dialog[open])_&]:translate-y-[calc(var(--u)*-39)] [body:has(dialog[open])_&]:scale-[1.296]",
              DESKTOP_WHILE_DIALOG_OPEN.bottle,
            )}
            style={placeVars(BOTTLE, DESKTOP_BOTTLE)}
          >
            {bottle && (
              <Image
                src={bottle.src}
                width={bottle.width}
                height={bottle.height}
                alt=""
                preload
                sizes="(min-width: 768px) 27vw, (min-width: 440px) 291px, 66vw"
                className="absolute inset-0 size-full select-none"
              />
            )}
            {cap && (
              <Image
                src={cap.src}
                width={cap.width}
                height={cap.height}
                alt=""
                preload
                sizes="(min-width: 768px) 27vw, (min-width: 440px) 291px, 66vw"
                className="absolute inset-0 size-full select-none"
              />
            )}
          </div>
        </div>

        <div
          style={{ animationDelay: `${LOGIN_AUTO_OPEN_MS}ms` }}
          className={cn(
            "absolute inset-x-0 bottom-0 animate-fade-up bg-linear-to-t from-black/60 to-transparent px-5 pt-12 pb-6",
            // Desktop: no bar along the foot; the button waits under the wordmark for anyone who closed the pop-up.
            "md:inset-x-auto md:bottom-auto md:left-[calc(50%-var(--du)*569)] md:top-[calc(var(--du)*470)] md:w-[calc(var(--du)*330)] md:bg-none md:p-0",
            "[body:has(dialog[open])_&]:invisible",
          )}
        >
          <LoginButton
            size="lg"
            fullWidth
            autoOpenAfterMs={LOGIN_AUTO_OPEN_MS}
            className="mx-auto flex max-w-md"
          />
        </div>
      </main>
      <LegalFooter
        className={cn(
          // Desktop (D-00): light grey type laid over the dark stage, 12px off the bottom, no grey strip.
          "md:absolute md:inset-x-0 md:bottom-3 md:h-10 md:justify-start md:gap-8 md:bg-transparent md:py-0",
          "md:px-[calc(50%-var(--du)*560)] md:text-xs md:text-white/70",
        )}
      />
    </div>
  );
}
