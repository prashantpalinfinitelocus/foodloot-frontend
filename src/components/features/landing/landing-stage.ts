import type { CSSProperties } from "react";

import type { Assets } from "@/constants/assets";

/** Width of the Figma landing frame; every hero position below is in these design units. */
export const STAGE_WIDTH = 393;

/** CSS length for `n` design units. The stage sets `--u` so the hero scales with the viewport width. */
export function units(n: number): string {
  return `calc(var(--u) * ${n})`;
}

/** Width and height of the Figma desktop landing frame (D-00, 4328:6420). */
export const DESKTOP_STAGE = { width: 1440, height: 900 } as const;

/**
 * Desktop design unit: the 1440 × 900 frame scaled to fit the viewport (by width, or by height on short
 * screens), so the whole composition keeps its proportions at every desktop size.
 */
export const DESKTOP_UNIT = `min(100vw / ${DESKTOP_STAGE.width}, 100dvh / ${DESKTOP_STAGE.height})`;

/** Absolute box at design coordinates (x, y) with size w × h (height optional). */
export function stageBox(x: number, y: number, w: number, h?: number): CSSProperties {
  return {
    position: "absolute",
    left: units(x),
    top: units(y),
    width: units(w),
    ...(h === undefined ? {} : { height: units(h) }),
  };
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h?: number;
}

/**
 * One element, two placements: the mobile one in `--u` units of the 393px frame, the desktop one (md and up) in
 * `--du` units of the 1440px frame. The numbers go into custom properties because inline styles can't depend on
 * a media query; `PLACED` turns them into position and size.
 */
export function placeVars(mobile: Box, desktop: Box): CSSProperties {
  const vars: Record<string, number> = {
    "--x": mobile.x,
    "--y": mobile.y,
    "--w": mobile.w,
    "--dx": desktop.x,
    "--dy": desktop.y,
    "--dw": desktop.w,
  };
  if (mobile.h !== undefined) vars["--h"] = mobile.h;
  if (desktop.h !== undefined) vars["--dh"] = desktop.h;
  return vars as CSSProperties;
}

/** Positions an element from `placeVars`. A missing height leaves the height to the content. */
export const PLACED =
  "absolute left-[calc(var(--u)*var(--x))] top-[calc(var(--u)*var(--y))] w-[calc(var(--u)*var(--w))] h-[calc(var(--u)*var(--h))] " +
  "md:left-[calc(var(--du)*var(--dx))] md:top-[calc(var(--du)*var(--dy))] md:w-[calc(var(--du)*var(--dw))] md:h-[calc(var(--du)*var(--dh))]";

/** The landing's media, from the Strapi library (`getAssets().landing`). */
export type LandingImages = Assets["landing"];

export interface LandingBubble {
  name: string;
  /** Which `landing` media file draws this bubble. */
  asset: Exclude<keyof LandingImages, "bottle" | "cap">;
  x: number;
  y: number;
  /** Bubble box on the desktop frame (D-00): top-left and diameter. */
  desktop: { x: number; y: number; size: number };
  delayMs: number;
}

/**
 * The landing's entrance, one after the other: the white band sweeps across, the bottle rises, the logo fades in, then
 * the bubbles drift in one by one. All of it is over before the log-in pop-up opens (`LOGIN_AUTO_OPEN_MS`).
 */
const BAND_MS = 400;
const BOTTLE_MS = 700;
/** Length of the `fade-up` animation (tailwind.config.mts), which the logo uses. */
const LOGO_MS = 350;
export const LANDING_INTRO = {
  bandMs: BAND_MS,
  bottleDelayMs: BAND_MS,
  bottleMs: BOTTLE_MS,
  logoDelayMs: BAND_MS + BOTTLE_MS,
  bubblesDelayMs: BAND_MS + BOTTLE_MS + LOGO_MS,
  bubbleStaggerMs: 80,
  bubbleMs: 500,
} as const;

const bubbleDelay = (index: number) => LANDING_INTRO.bubblesDelayMs + index * LANDING_INTRO.bubbleStaggerMs;

const BUBBLE_SIZE = 85;

export const LANDING_BUBBLE_SIZE = BUBBLE_SIZE;

// Desktop bubbles measured on D-00 (4328:6420): they circle the bottle on the right half. The box is the visible
// ring (Figma's ring ellipse fades out over its outer 15%), which is what the uploaded bubble art fills.
export const LANDING_BUBBLES: readonly LandingBubble[] = [
  { name: "burger", asset: "bubbleBurger", x: 21.5, y: 91.5, desktop: { x: 792, y: 45, size: 105 }, delayMs: bubbleDelay(0) },
  { name: "noodles", asset: "bubbleNoodles", x: 288.5, y: 99.5, desktop: { x: 1127, y: 57, size: 101 }, delayMs: bubbleDelay(1) },
  { name: "fries", asset: "bubbleFries", x: 4.5, y: 213.5, desktop: { x: 772, y: 199, size: 101 }, delayMs: bubbleDelay(2) },
  { name: "momo", asset: "bubbleMomo", x: 300, y: 254, desktop: { x: 1141.5, y: 250.5, size: 99 }, delayMs: bubbleDelay(3) },
  { name: "pizza", asset: "bubblePizza", x: 292.5, y: 404.5, desktop: { x: 1130, y: 436, size: 105 }, delayMs: bubbleDelay(4) },
];

/**
 * The landing background (Figma 1951:50086): flat charcoal, a touch lighter in the middle and darker in the
 * corners. Drawn in CSS instead of shipping a photo of it; colours sampled from the design export.
 */
export const LANDING_BACKGROUND =
  "radial-gradient(farthest-corner at 50% 45%, #212121 0%, #1f1f1f 35%, #1b1b1b 70%, #151515 100%)";
