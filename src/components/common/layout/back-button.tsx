"use client";

import { useAppView } from "@/components/common/app-view";
import { ArrowLeftIcon } from "@/components/icons";
import type { AppView } from "@/constants/views";
import { cn } from "@/lib/utils/cn";

export interface BackButtonProps {
  fallback?: AppView;
  className?: string;
}

export function BackButton({ fallback = "home", className }: BackButtonProps) {
  const { back } = useAppView();

  return (
    <button
      type="button"
      onClick={() => back(fallback)}
      className={cn(
        "-ml-3 grid size-11 sm:-ml-2 place-items-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white",
        className,
      )}
    >
      <ArrowLeftIcon />
      <span className="sr-only">Go back</span>
    </button>
  );
}
