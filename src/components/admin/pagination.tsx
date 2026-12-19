import Link from "next/link";

import { cn } from "@/lib/utils/cn";

import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

const BTN = "inline-flex h-[42px] items-center gap-2 rounded-xl border border-(--a-line) bg-white px-4 text-base font-medium shadow-(--a-elev-1)";

/** Previous / Next as links that keep the current filters (page lives in the query string). */
export function Pagination({ page, pages, shown, total, summary, hrefFor }: { summary?: string; page: number; pages: number; shown: number; total: number; hrefFor: (page: number) => string }) {
  return (
    <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-(--a-muted)">
        Showing {shown} of {total}{summary ? ` · ${summary}` : ""}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={BTN}>
            <ChevronLeftIcon /> Previous
          </Link>
        ) : (
          <span className={cn(BTN, "opacity-50")} aria-disabled>
            <ChevronLeftIcon /> Previous
          </span>
        )}
        {page < pages ? (
          <Link href={hrefFor(page + 1)} className={BTN}>
            <ChevronRightIcon /> Next
          </Link>
        ) : (
          <span className={cn(BTN, "opacity-50")} aria-disabled>
            <ChevronRightIcon /> Next
          </span>
        )}
      </div>
    </div>
  );
}
