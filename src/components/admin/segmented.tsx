"use client";

import { cn } from "@/lib/utils/cn";

/** A pill-shaped single choice (Tier, Region, Vouchers from). Radio semantics, one option on. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("inline-flex h-10 items-center gap-1 rounded-2xl bg-(--a-fill) p-1", className)}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option.value)}
            className={cn("inline-flex h-8 cursor-pointer items-center rounded-xl px-4 text-base font-medium", on ? "bg-white text-(--a-ink) shadow-(--a-elev-1)" : "text-(--a-muted) hover:text-(--a-ink)")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
