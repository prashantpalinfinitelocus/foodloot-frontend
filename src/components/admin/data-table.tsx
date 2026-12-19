import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Plain table primitives with the admin look: uppercase label header, hairline rows, 80px body rows. A table wider
 * than the screen scrolls sideways inside its own box instead of pushing the page wider.
 */
export function DataTable({ className, ...rest }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="relative max-w-full overflow-x-auto">
      <table className={cn("w-full border-collapse text-left", className)} {...rest} />
    </div>
  );
}

export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn("border-b border-(--a-line) px-0 pb-[7px] pr-4 pt-1.5 text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)", className)}
      {...rest}
    />
  );
}

export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("border-b border-(--a-line) py-4 pr-4 align-middle text-base", className)} {...rest} />;
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-16 text-center text-base text-(--a-muted)">
        {children}
      </td>
    </tr>
  );
}

export function Meter({ value, max, tone }: { value: number; max: number; tone: "dark" | "amber" | "red" }) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  const bar = tone === "red" ? "bg-(--a-red)" : tone === "amber" ? "bg-(--a-amber)" : "bg-(--a-ink)";
  return (
    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-(--a-fill)" aria-hidden>
      <div className={cn("h-full rounded-full", bar)} style={{ width: `${Math.max(pct, value > 0 ? 6 : 6)}%` }} />
    </div>
  );
}
