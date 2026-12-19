import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export interface NumberedStepProps {
  number: number;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function NumberedStep({ number, title, description, icon, children, className }: NumberedStepProps) {
  return (
    <li
      className={cn(
        "flex flex-col gap-2.5 rounded-2xl bg-[#f4f4f4] px-3 py-2.5 md:gap-[12.5px] md:rounded-[20px] md:px-[15px] md:py-[12.5px]",
        className,
      )}
    >
      <div className="flex items-center gap-3 md:gap-[15px]">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white text-ink md:size-[55px] md:rounded-[10px] md:[&>svg]:size-[35px]">
          {icon ?? <span className="text-lg font-bold text-brand">{number}</span>}
        </span>
        <div className="min-w-0">
          <h3 className="text-base leading-[1.4] font-semibold text-ink">
            <span className="sr-only">Step {number}: </span>
            {title}
          </h3>
          {description && <p className="mt-0.5 text-xs leading-[1.5] text-muted md:text-sm">{description}</p>}
        </div>
      </div>
      {children}
    </li>
  );
}
