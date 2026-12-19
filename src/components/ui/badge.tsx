import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

const variants = {
  outline: "border-[1.5px] border-brand bg-white text-brand",
  solid: "bg-brand text-white",
  muted: "bg-surface text-muted",
} as const;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof variants;
}

export function Badge({ variant = "outline", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-[0.14em] sm:text-sm",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
