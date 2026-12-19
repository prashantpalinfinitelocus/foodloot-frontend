import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/** The dark action bar pinned to the bottom of a form page: a status line on the left, actions on the right (Figma 03, 04, 07, 08). */
export function StickyBar({ children, actions, className }: { children: ReactNode; actions: ReactNode; className?: string }) {
  return (
    <div
      role="region"
      aria-label="Actions"
      className={cn("sticky bottom-2 z-10 mt-auto flex min-h-[74px] flex-col items-stretch gap-1 rounded-3xl bg-linear-to-b from-[#2b2b2b] to-[#1c1c1c] py-3 pl-5 pr-3 text-white sm:bottom-3 sm:flex-row sm:items-center sm:gap-6 sm:pl-6 shadow-[0_8px_24px_rgba(17,17,17,0.24)]", className)}
    >
      <p className="min-w-0 flex-1 pt-1 text-sm font-medium leading-[1.4] max-sm:empty:hidden sm:pt-0 sm:text-base">{children}</p>
      {/* Phones: the message on top, the actions under it on the right. */}
      <div className="flex shrink-0 items-center justify-end gap-3">{actions}</div>
    </div>
  );
}

/** A text action on the dark bar (Cancel, Back). */
export function BarLink({ children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={cn("cursor-pointer px-4 py-3 text-base font-medium text-white hover:opacity-80 disabled:opacity-50", className)} {...rest}>
      {children}
    </button>
  );
}
