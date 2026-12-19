import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center px-2 py-10 text-center", className)}>
      <span className="grid size-24 place-items-center rounded-full bg-[#f5f5f5] text-ink">{icon}</span>
      <h2 className="mt-5 max-w-xs text-xl leading-6 font-bold text-[#111111] uppercase">{title}</h2>
      {description && <p className="mt-1 max-w-sm text-base leading-[1.4] text-muted">{description}</p>}
      {action && <div className="mt-5 flex w-full max-w-sm flex-col items-center gap-3">{action}</div>}
    </div>
  );
}
