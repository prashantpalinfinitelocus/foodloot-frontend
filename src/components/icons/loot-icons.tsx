import type { SVGProps } from "react";

import { cn } from "@/lib/utils/cn";

type GlyphProps = Omit<SVGProps<SVGSVGElement>, "children">;

function glyph(className: string | undefined, fallback: string) {
  return cn(fallback, "shrink-0", className);
}

/** Two-tone padlock from the Loot screens (ink body, brand-red keyhole). */
export function LootLockIcon({ className, ...props }: GlyphProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={glyph(className, "size-7")} {...props}>
      <path
        d="M7 11.67V9.33C7 5.47 8.17 2.33 14 2.33s7 3.14 7 7v2.34M19.84 25.67H8.17c-4.67 0-5.84-1.17-5.84-5.84V17.5c0-4.67 1.17-5.83 5.84-5.83h11.67c4.66 0 5.83 1.16 5.83 5.83v2.33c0 4.67-1.17 5.84-5.83 5.84Z"
        stroke="#121212"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 21.58a2.92 2.92 0 1 0 0-5.83 2.92 2.92 0 0 0 0 5.83Z"
        className="stroke-brand"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Rounded "copy" glyph used next to Loot coupon codes. */
export function CopyCodeIcon({ className, ...props }: GlyphProps) {
  return (
    <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={glyph(className, "size-4")} {...props}>
      <path
        d="M12.29 9.74v3.46c0 2.88-1.15 4.03-4.03 4.03H4.8c-2.88 0-4.03-1.15-4.03-4.03V9.74c0-2.88 1.15-4.03 4.03-4.03h3.46m4.03 4.03c0-2.88-1.15-4.03-4.03-4.03m4.03 4.03v2.55h.9c2.89 0 4.04-1.15 4.04-4.03V4.8c0-2.88-1.15-4.03-4.03-4.03H9.74c-2.88 0-4.03 1.15-4.03 4.03v.9h2.55"
        stroke="currentColor"
        strokeWidth="1.54"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const SIL = { fill: "#fff", stroke: "#111", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Fries carton silhouette (Treat tier). */
export function FriesSilhouette({ className, ...props }: GlyphProps) {
  return (
    <svg viewBox="0 0 44 42" aria-hidden="true" className={glyph(className, "h-10 w-11")} {...props}>
      <g {...SIL} strokeWidth="2.06">
        <path d="M8.25 8.25 11.69 6.88l2.75 13.75H11L8.25 8.25Z" />
        <path d="M13.06 4.13h4.13l1.37 16.5h-4.12L13.06 4.13Z" />
        <path d="M19.94 2.06h4.12v19.25h-4.12V2.06Z" />
        <path d="m26.81 3.44 4.13.69-1.38 16.5h-4.12l1.37-17.19Z" />
        <path d="m33 6.88 3.44 1.37-2.75 12.38h-3.44L33 6.88Z" />
        <path d="M6.88 18.56c10.08 4.13 20.16 4.13 30.24 0l-3.43 22H10.31l-3.43-22Z" />
      </g>
    </svg>
  );
}

/** Gift box silhouette (Loot tier); Figma "asset/sil-gift". */
export function GiftSilhouette({ className, ...props }: GlyphProps) {
  return (
    <svg viewBox="0 0 22 20" aria-hidden="true" className={glyph(className, "h-6 w-[26px]")} {...props}>
      <g {...SIL} strokeWidth="1.02">
        <path d="M3.63 9.09h14.55v9.55H3.63V9.09Z" />
        <path d="M1.82 5.45H20v3.64H1.82V5.45Z" />
        <path fill="none" d="M10.91 5.45v13.19" />
        <path d="M10.3 4.49C8.02.86 4.39 1.31 5.75 3.58c.73.91 2.73.91 4.55.91Z" />
        <path d="M10.91 4.49c2.27-3.63 5.9-3.18 4.54-.91-.73.91-2.73.91-4.54.91Z" />
      </g>
    </svg>
  );
}

/** Burger silhouette (Feast tier). */
export function BurgerSilhouette({ className, ...props }: GlyphProps) {
  return (
    <svg viewBox="0 0 27 25" aria-hidden="true" className={glyph(className, "h-6 w-[26px]")} {...props}>
      <g {...SIL} strokeWidth="1.26">
        <path d="M3.8 8.84c0-8.79 20.08-8.79 20.08 0H3.8Z" />
        <path
          fill="none"
          d="M3.38 11.46c1.39 1.67 2.79 1.67 4.18 0 1.4 1.67 2.8 1.67 4.19 0 1.39 1.67 2.79 1.67 4.18 0 1.4 1.67 2.79 1.67 4.18 0 1.4 1.67 2.8 1.67 4.19 0"
        />
        <rect x="4.43" y="15.01" width="18.83" height="1.67" rx=".84" />
        <path d="M3.8 18.99h20.08v.83c0 1.96-.97 2.93-2.93 2.93H6.73c-1.95 0-2.93-.97-2.93-2.93v-.83Z" />
      </g>
      <g fill="#111">
        <circle cx="10.28" cy="4.97" r=".63" />
        <circle cx="14.05" cy="3.71" r=".63" />
        <circle cx="17.82" cy="5.39" r=".63" />
      </g>
    </svg>
  );
}

/** Pizza slice silhouette (Bite tier). */
export function PizzaSilhouette({ className, ...props }: GlyphProps) {
  return (
    <svg viewBox="0 0 27 24" aria-hidden="true" className={glyph(className, "h-6 w-[26px]")} {...props}>
      <g {...SIL} strokeWidth="1.27">
        <path d="M2.53 4.22c7.31-3.38 14.63-3.38 21.94 0L13.5 22.78 2.53 4.22Z" />
        <path fill="none" d="M4.22 7.59c6.18-2.81 12.37-2.81 18.56 0" />
      </g>
      <g fill="none" stroke="#111" strokeWidth="1.05">
        <circle cx="10.97" cy="11.81" r="1.16" />
        <circle cx="16.45" cy="13.08" r="1.16" />
        <circle cx="13.29" cy="17.51" r=".95" />
      </g>
    </svg>
  );
}
