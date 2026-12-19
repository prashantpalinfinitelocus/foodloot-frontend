import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export interface CodeMessageProps {
  id?: string;
  tone: "error" | "warning" | "pending";
  children: ReactNode;
  className?: string;
}

export function CodeMessage({ id, tone, children, className }: CodeMessageProps) {
  return (
    <p
      id={id}
      role={tone === "pending" ? "status" : "alert"}
      className={cn("flex items-start gap-2 text-xs leading-[1.5] font-semibold text-ink md:gap-2.5 md:text-sm", className)}
    >
      {tone !== "pending" ? (
        <span
          aria-hidden="true"
          className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white md:size-[25px] md:text-sm"
        >
          !
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="size-5 shrink-0 animate-spin rounded-full border-[3px] border-ink border-r-transparent motion-reduce:animate-none md:size-[25px]"
        />
      )}
      <span className="pt-px">{children}</span>
    </p>
  );
}
