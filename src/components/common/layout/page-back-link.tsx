"use client";

import { useAppView } from "@/components/common/app-view";
import { ArrowLeftIcon } from "@/components/icons";
import type { AppView } from "@/constants/views";
import { cn } from "@/lib/utils/cn";

export interface PageBackLinkProps {
  /** What the link says, e.g. "Rewards". */
  label: string;
  /** Where to go when there is no history to go back to. */
  fallback?: AppView;
  className?: string;
}

/**
 * The desktop in-page back link ("← REWARDS" in Figma 4328:8725): a 44px arrow target and a 14px bold label.
 * Desktop only; mobile goes back from the header.
 */
export function PageBackLink({ label, fallback = "home", className }: PageBackLinkProps) {
  const { back } = useAppView();
  return (
    <button
      type="button"
      onClick={() => back(fallback)}
      className={cn(
        "group hidden h-11 items-center self-start rounded-lg pr-2 text-sm leading-[1.5] font-bold tracking-[0.06em] text-ink uppercase md:inline-flex",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
        className,
      )}
    >
      <span aria-hidden="true" className="grid size-11 place-items-center">
        <ArrowLeftIcon className="size-5 transition-transform group-hover:-translate-x-0.5" />
      </span>
      <span className="sr-only">{`Back to ${label}`}</span>
      <span aria-hidden="true">{label}</span>
    </button>
  );
}
