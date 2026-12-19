import type { ReactNode } from "react";

import { AlertIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";

export type FieldMessageTone = "error" | "pending" | "success" | "info";

export interface FieldMessageProps {
  id?: string;
  tone?: FieldMessageTone;
  children: ReactNode;
  className?: string;
}

export function FieldMessage({
  id,
  tone = "error",
  children,
  className,
}: FieldMessageProps) {
  return (
    <p
      id={id}
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 text-sm font-medium",
        tone === "success" ? "text-green-700" : "text-ink",
        className,
      )}
    >
      {tone === "error" && (
        <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-[5px] bg-brand text-white">
          <AlertIcon className="size-3" />
        </span>
      )}
      {tone === "pending" && (
        <span
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 animate-spin rounded-full border-2 border-ink border-r-transparent motion-reduce:animate-none"
        />
      )}
      <span>{children}</span>
    </p>
  );
}
