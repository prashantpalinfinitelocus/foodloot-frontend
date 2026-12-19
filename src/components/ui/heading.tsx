import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

const sizes = {
  sm: "text-xl sm:text-2xl",
  md: "text-2xl sm:text-3xl",
  lg: "text-3xl sm:text-4xl lg:text-5xl",
} as const;

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: "h1" | "h2" | "h3";
  size?: keyof typeof sizes;
}

export function Heading({ as: Tag = "h2", size = "md", className, ...props }: HeadingProps) {
  return (
    <Tag
      className={cn(
        "font-display font-bold uppercase leading-none tracking-tight text-ink [font-variant-numeric:lining-nums]",
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
