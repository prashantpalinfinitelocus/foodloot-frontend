"use client";

import Image from "next/image";
import type { CSSProperties } from "react";

import { useAssets } from "@/components/common/assets-provider";
import type { Assets } from "@/constants/assets";
import { cn } from "@/lib/utils/cn";

type BubbleKey = keyof Assets["bubbles"];

/** Which auth pop-up the bubbles frame. Each has its own arrangement in Figma. */
export type BubbleLayout = "login" | "otp" | "otpError" | "signup";

/** Centre (from the card's top centre, px) and ring diameter, or null where the step has no such bubble. */
type Spot = { x: number; y: number; size: number } | null;

interface Bubble {
  asset?: BubbleKey;
  /** The food icon's size against its Figma bubble ring, so icons scale with the ring. */
  iconScale?: number;
  at: Record<BubbleLayout, Spot>;
  /** The same spots on the 480px desktop pop-ups (md and up). */
  desktop: Record<BubbleLayout, Spot>;
}

const spot = (x: number, y: number, size: number): Spot => ({ x, y, size });

// Measured on the Figma pop-ups: 01 Log in (1951:44456), 02 OTP (1951:44286), 02b OTP wrong / expired
// (1951:44624) and 03 Sign up (1951:44797). Figma moves between them with a Dissolve (250ms ease-out), so the
// bubbles glide to each step's spots on that timing, and the ones a step doesn't have fade out.
// Desktop spots come from D-01 (4328:6487), D-02 / D-02c (4328:6634, 4328:6935), D-02b (4328:6783) and D-03
// (4328:7086): about 1.15× the mobile arrangement, nudged per step.
const BUBBLES: Bubble[] = [
  {
    asset: "noodles",
    iconScale: 46 / 52,
    at: { login: spot(-130, -196, 52), otp: spot(-132, -188, 52), otpError: spot(-138, -172, 52), signup: spot(-118, -100, 41) },
    desktop: { login: spot(-150, -225, 58), otp: spot(-152, -216, 58), otpError: spot(-159, -197, 58), signup: spot(-134, -115, 45) },
  },
  {
    asset: "burger",
    iconScale: 70 / 81,
    at: { login: spot(-76, -116, 81), otp: spot(-76, -114, 81), otpError: spot(-78, -104, 81), signup: spot(-68, -55, 63) },
    desktop: { login: spot(-88, -133, 93), otp: spot(-88, -131, 93), otpError: spot(-90, -119, 93), signup: spot(-77, -63, 72) },
  },
  {
    asset: "pizza",
    iconScale: 58 / 70,
    at: { login: spot(39, -206, 70), otp: spot(41, -196, 70), otpError: spot(47, -168, 70), signup: spot(49, -95, 55) },
    desktop: { login: spot(45, -237, 81), otp: spot(48, -225, 81), otpError: spot(55, -193, 81), signup: spot(58, -110, 63) },
  },
  {
    asset: "fries",
    iconScale: 42 / 46,
    at: { login: spot(125, -148, 46), otp: spot(127, -142, 46), otpError: spot(133, -136, 46), signup: spot(108, -55, 36) },
    desktop: { login: spot(144, -170, 52), otp: spot(147, -163, 52), otpError: spot(154, -156, 52), signup: spot(127, -63, 41) },
  },
  {
    asset: "food",
    iconScale: 50 / 55,
    at: { login: spot(95, -48, 55), otp: spot(97, -48, 55), otpError: spot(99, -52, 55), signup: spot(70, -24, 43) },
    desktop: { login: spot(110, -55, 62), otp: spot(112, -55, 62), otpError: spot(114, -59, 62), signup: spot(83, -27, 48) },
  },
  {
    at: { login: spot(66, -114, 8), otp: spot(66, -114, 8), otpError: spot(66, -114, 8), signup: null },
    desktop: { login: spot(77, -131, 9), otp: spot(77, -131, 9), otpError: spot(77, -131, 9), signup: null },
  },
  {
    at: { login: spot(-148, -114, 10), otp: spot(-148, -114, 10), otpError: spot(-148, -114, 10), signup: null },
    desktop: { login: spot(-170, -131, 11), otp: spot(-170, -131, 11), otpError: spot(-170, -131, 11), signup: null },
  },
  {
    at: { login: spot(152, -84, 8), otp: spot(152, -84, 8), otpError: spot(152, -84, 8), signup: null },
    desktop: { login: spot(175, -96, 9), otp: spot(175, -96, 9), otpError: spot(175, -96, 9), signup: null },
  },
  {
    at: { login: spot(-56, -54, 16), otp: spot(-56, -54, 16), otpError: spot(-56, -54, 16), signup: null },
    desktop: { login: spot(-64, -62, 18), otp: spot(-64, -62, 18), otpError: spot(-64, -62, 18), signup: null },
  },
  {
    at: { login: spot(20, -164, 14), otp: null, otpError: null, signup: spot(13, -115, 11) },
    desktop: { login: spot(24, -188, 16), otp: null, otpError: null, signup: spot(18, -132, 12) },
  },
  {
    at: { login: spot(-20, -140, 10), otp: spot(-20, -140, 10), otpError: spot(-20, -140, 10), signup: spot(-18, -103, 8) },
    desktop: { login: spot(-22, -161, 11), otp: spot(-22, -161, 11), otpError: spot(-22, -161, 11), signup: spot(-18, -119, 9) },
  },
];

/**
 * Where a bubble sits for a step (on the mobile pop-up, or the desktop one with `screen: "desktop"`). One the
 * step doesn't have keeps its log-in spot and fades out there.
 */
export function bubblePlace(index: number, layout: BubbleLayout, screen: "mobile" | "desktop" = "mobile") {
  const bubble = BUBBLES[index];
  const spots = screen === "desktop" ? bubble?.desktop : bubble?.at;
  const here = spots?.[layout] ?? null;
  const place = here ?? spots?.login ?? spots?.signup ?? { x: 0, y: 0, size: 0 };
  return { ...place, visible: here !== null };
}

/**
 * Where the bottle's neck sits, from the card's top centre: the bubbles pop out of it. Sign up shows a smaller
 * bottle set lower.
 */
const NECK = {
  mobile: (layout: BubbleLayout) => (layout === "signup" ? -76 : -100),
  desktop: (layout: BubbleLayout) => (layout === "signup" ? -88 : -112),
};

/** The pop-up dissolves in over 350ms; the bubbles start bursting out partway through, one after another. */
export const POP_TIMING = { start: 120, stagger: 45, duration: 650 } as const;

/**
 * Food bubbles around the pop-up bottle, positioned from the card's top centre (the media slot they live in
 * starts 108px above the card). When the pop-up opens they burst out of the bottle's neck to their spots, the
 * nearest first, then bob gently; moving between steps glides them to the next step's spots.
 */
export function FoodBubbles({ layout = "login", className }: { layout?: BubbleLayout; className?: string }) {
  const assets = useAssets();
  const neck = NECK.mobile(layout);
  const byDistance = BUBBLES.map((_, index) => {
    const { x, y } = bubblePlace(index, layout);
    return { index, distance: Math.hypot(x, y - neck) };
  })
    .sort((a, b) => a.distance - b.distance)
    .map((entry) => entry.index);
  return (
    <div
      aria-hidden="true"
      data-layout={layout}
      style={{ "--neck-y": `${neck}px`, "--desktop-neck-y": `${NECK.desktop(layout)}px` } as CSSProperties}
      className={cn(
        "pointer-events-none absolute inset-0 [--bubble-spread:1] sm:[--bubble-spread:1.15]",
        className,
      )}
    >
      {BUBBLES.map((bubble, index) => {
        const bubbleAsset = bubble.asset ? assets.bubbles[bubble.asset] : null;
        const { x, y, size, visible } = bubblePlace(index, layout);
        const desktop = bubblePlace(index, layout, "desktop");
        const box = Math.round(size * (bubble.iconScale ?? 1));
        const desktopBox = Math.round(desktop.size * (bubble.iconScale ?? 1));
        const popDelay = POP_TIMING.start + byDistance.indexOf(index) * POP_TIMING.stagger;
        // Each bubble bobs on its own rhythm and drift, so they never move in step.
        const float: CSSProperties = {
          animationDelay: `${popDelay + POP_TIMING.duration}ms`,
          animationDuration: `${3200 + ((index * 530) % 1500)}ms`,
          ["--drift-x" as string]: `${index % 2 === 0 ? 2 : -2}px`,
          ["--sway" as string]: `${index % 3 === 0 ? -3 : 3}deg`,
        };
        return (
          <span
            key={index}
            // Custom properties, not width/transform, so the md: classes can swap in the desktop spot.
            style={
              {
                "--box": `${box}px`,
                "--x": `${x}px`,
                "--y": `${y}px`,
                "--desktop-box": `${desktopBox}px`,
                "--desktop-x": `${desktop.x}px`,
                "--desktop-y": `${desktop.y}px`,
                opacity: visible ? 1 : 0,
              } as CSSProperties
            }
            className={cn(
              "absolute top-[108px] left-1/2 transition-[transform,width,height,opacity] duration-250 ease-out",
              "size-(--box) [transform:translate(calc(-50%+var(--x)*var(--bubble-spread)),calc(-50%+var(--y)*var(--bubble-spread)))]",
              "md:size-(--desktop-box) md:[transform:translate(calc(-50%+var(--desktop-x)),calc(-50%+var(--desktop-y)))]",
              // The way back to the neck, for the pop: undoes the spot's offset.
              "[--pop-x:calc(var(--x)*var(--bubble-spread)*-1)] [--pop-y:calc(var(--neck-y)-var(--y)*var(--bubble-spread))]",
              "md:[--pop-x:calc(var(--desktop-x)*-1)] md:[--pop-y:calc(var(--desktop-neck-y)-var(--desktop-y))]",
            )}
          >
            <span data-bubble-pop="" className="block size-full animate-bubble-pop" style={{ animationDelay: `${popDelay}ms` }}>
              <span
                data-bubble-float=""
                style={float}
                className={cn(
                  "block size-full animate-bubble-float",
                  !bubbleAsset &&
                    "rounded-full border border-white/50 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.45),rgba(255,255,255,0.08)_60%,rgba(255,255,255,0.2))] shadow-[inset_0_0_12px_rgba(255,255,255,0.35)]",
                )}
              >
                {bubbleAsset && (
                  <Image
                    src={bubbleAsset.src}
                    width={bubbleAsset.width}
                    height={bubbleAsset.height}
                    alt=""
                    className="size-full object-contain select-none"
                  />
                )}
              </span>
            </span>
          </span>
        );
      })}
    </div>
  );
}
