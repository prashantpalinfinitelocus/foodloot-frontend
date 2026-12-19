import { cn } from "@/lib/utils/cn";

import { CheckIcon } from "./icons";

/** The steps of adding vouchers (Figma 07/08): numbered circles joined by a hairline across the width. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-3 border-y border-(--a-line) py-[15px] sm:gap-4" aria-label="Progress">
      {steps.map((label, i) => {
        const done = i < current;
        const on = i === current;
        return (
          <li key={label} className={cn("flex min-w-0 items-center gap-2 sm:gap-3", i < steps.length - 1 && "flex-1")} aria-current={on ? "step" : undefined}>
            <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold", done || on ? "bg-(--a-ink) text-white" : "bg-(--a-fill) text-(--a-muted)")}>
              {done ? <CheckIcon size={14} /> : i + 1}
            </span>
            <span className={cn("whitespace-nowrap text-sm font-semibold sm:text-base", done || on ? "text-(--a-ink)" : "text-(--a-muted)")}>{label}</span>
            {i < steps.length - 1 ? <span className={cn("h-px flex-1", done ? "bg-(--a-ink)" : "bg-(--a-line)")} aria-hidden /> : null}
          </li>
        );
      })}
    </ol>
  );
}
