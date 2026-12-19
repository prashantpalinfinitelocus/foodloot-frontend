import type { ComponentType, SVGProps } from "react";

import { cn } from "@/lib/utils/cn";
import type { RewardTier } from "@/types/rewards";

type IconProps = SVGProps<SVGSVGElement>;

const line = { strokeWidth: 1.125, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function TierBiteIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 21" fill="none" stroke="currentColor" aria-hidden="true" className={cn("h-5 w-6 shrink-0", className)} {...props}>
      <path d="M2.25 3.75C8.75.75 15.25.75 21.75 3.75L12 20.25 2.25 3.75Z" fill="#f5f5f5" {...line} />
      <path d="M3.75 6.75c5.5-2.5 11-2.5 16.5 0" {...line} />
      <circle cx="9.75" cy="10.5" r="1.03" strokeWidth="0.94" />
      <circle cx="14.63" cy="11.63" r="1.03" strokeWidth="0.94" />
      <circle cx="11.81" cy="15.56" r="0.84" strokeWidth="0.94" />
    </svg>
  );
}

export function TierFeastIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 23" fill="none" stroke="currentColor" aria-hidden="true" className={cn("h-[22px] w-6 shrink-0", className)} {...props}>
      <path d="M3 9.66c0-7.88 18-7.88 18 0H3Z" fill="#f5f5f5" {...line} />
      <path d="M2.63 12c1.25 1.5 2.5 1.5 3.75 0 1.25 1.5 2.5 1.5 3.75 0 1.25 1.5 2.5 1.5 3.75 0 1.25 1.5 2.5 1.5 3.75 0 1.25 1.5 2.5 1.5 3.75 0" {...line} />
      <rect x="3.56" y="15.19" width="16.88" height="1.5" rx="0.75" fill="#f5f5f5" strokeWidth="1.125" />
      <path d="M3 18.75h18v.75c0 1.75-.88 2.63-2.63 2.63H5.63C3.88 22.13 3 21.25 3 19.5v-.75Z" fill="#f5f5f5" {...line} />
      <circle cx="8.81" cy="6.19" r="0.56" fill="currentColor" stroke="none" />
      <circle cx="12.19" cy="5.06" r="0.56" fill="currentColor" stroke="none" />
      <circle cx="15.56" cy="6.56" r="0.56" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Fries carton (Treat tier). */
export function TierTreatIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 23" fill="none" stroke="currentColor" aria-hidden="true" className={cn("h-[22px] w-6 shrink-0", className)} {...props}>
      <path d="m4.5 4.5 1.88-.75 1.5 7.5H6L4.5 4.5Z" fill="#f5f5f5" {...line} />
      <path d="M7.13 2.25h2.25l.75 9H7.88l-.75-9Z" fill="#f5f5f5" {...line} />
      <path d="M10.88 1.13h2.25v10.5h-2.25V1.13Z" fill="#f5f5f5" {...line} />
      <path d="m14.63 1.88 2.25.37-.75 9h-2.25l.75-9.37Z" fill="#f5f5f5" {...line} />
      <path d="m18 3.75 1.88.75-1.5 6.75H16.5L18 3.75Z" fill="#f5f5f5" {...line} />
      <path d="M3.75 10.13c5.5 2.25 11 2.25 16.5 0l-1.88 12H5.63l-1.88-12Z" fill="#f5f5f5" {...line} />
    </svg>
  );
}

/** Gift box (Loot tier). */
export function TierLootIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 22 20" fill="none" stroke="currentColor" aria-hidden="true" className={cn("h-5 w-[22px] shrink-0", className)} {...props}>
      <g strokeWidth="1.02" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.63 9.09h14.55v9.55H3.63V9.09Z" fill="#f5f5f5" />
        <path d="M1.82 5.45H20v3.64H1.82V5.45Z" fill="#f5f5f5" />
        <path d="M10.91 5.45v13.19" />
        <path d="M10.3 4.49C8.02.86 4.39 1.31 5.75 3.58c.73.91 2.73.91 4.55.91Z" fill="#f5f5f5" />
        <path d="M10.91 4.49c2.27-3.63 5.9-3.18 4.54-.91-.73.91-2.73.91-4.54.91Z" fill="#f5f5f5" />
      </g>
    </svg>
  );
}

/** Each reward tier's icon, shown before its name (Figma "asset/sil-*", brand red). */
export const TIER_ICONS: Record<RewardTier, ComponentType<IconProps>> = {
  treat: TierTreatIcon,
  bite: TierBiteIcon,
  feast: TierFeastIcon,
  loot: TierLootIcon,
};

export function ChevronUpIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" aria-hidden="true" className={cn("size-8 shrink-0", className)} {...props}>
      <path d="M10.64 18.68 16 13.32l5.36 5.36" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SortArrowsIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 42 42" fill="none" stroke="currentColor" aria-hidden="true" className={cn("size-[42px] shrink-0", className)} {...props}>
      <path
        d="m14.82 17.37 2.55-2.56 2.56 2.56m-2.56-2.56v12.38m9.81-2.56-2.56 2.56-2.56-2.56m2.56 2.56V14.81"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StateGiftIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className={cn("size-14 shrink-0", className)} {...props}>
      <g strokeWidth="2.33" strokeLinecap="round" strokeLinejoin="round">
        <path
          stroke="#121212"
          d="M46.6 23.33H9.26V42c0 7 2.34 9.33 9.34 9.33h18.66c7 0 9.34-2.33 9.34-9.33V23.33Zm3.57-7v2.34c0 2.56-1.24 4.66-4.67 4.66h-35c-3.57 0-4.67-2.1-4.67-4.66v-2.34c0-2.56 1.1-4.66 4.67-4.66h35c3.43 0 4.67 2.1 4.67 4.66ZM20.86 23.33v12c0 1.86 2.05 2.96 3.62 1.96l2.19-1.45c.8-.51 1.8-.51 2.57 0l2.07 1.4c1.54 1.03 3.62-.07 3.62-1.94V23.33H20.86Z"
        />
        <path
          stroke="#f40009"
          d="M26.95 11.45H14.07a2.15 2.15 0 0 1 .07-3.03l3.31-3.32c.86-.86 2.29-.86 3.15 0l6.35 6.35Zm14.53 0H28.6l6.35-6.35c.86-.86 2.29-.86 3.15 0l3.31 3.32c.84.84.87 2.17.07 3.03Z"
        />
      </g>
    </svg>
  );
}

export function StateSearchIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className={cn("size-14 shrink-0", className)} {...props}>
      <g strokeWidth="2.33" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="26.83" cy="26.83" r="22.17" stroke="#121212" />
        <path d="m51.33 51.33-4.66-4.66" stroke="#f40009" />
      </g>
    </svg>
  );
}
