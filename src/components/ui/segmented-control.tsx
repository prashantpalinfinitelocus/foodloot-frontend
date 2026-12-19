"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  variant?: "pill" | "outline";
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  variant = "pill",
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex",
        variant === "pill" && "gap-1 rounded-2xl bg-surface p-1",
        variant === "outline" && "overflow-hidden rounded-xl border-2 border-ink",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={cn(
              "grid place-items-center transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
              variant === "pill" &&
                cn(
                  "h-10 flex-1 rounded-xl text-xs leading-[1.5] font-semibold tracking-[0.06em] uppercase sm:text-sm",
                  active ? "bg-brand text-white shadow-sm" : "text-muted hover:text-ink",
                ),
              variant === "outline" &&
                cn("size-10", active ? "bg-ink text-white" : "bg-white text-ink hover:bg-surface"),
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
