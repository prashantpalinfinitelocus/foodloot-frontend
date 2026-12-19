import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

const widths = {
  narrow: "max-w-md",
  content: "max-w-3xl",
  /** The desktop frame's content column: 1120px between 160px margins at 1440. */
  wide: "max-w-[1168px]",
} as const;

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  width?: keyof typeof widths;
}

export function Container({ width = "wide", className, ...props }: ContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-5 sm:px-6", widths[width], className)}
      {...props}
    />
  );
}
