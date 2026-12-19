import Link from "next/link";

import { cn } from "@/lib/utils/cn";

export interface TabItem {
  key: string;
  label: string;
  count?: number;
  href: string;
}

/** Segmented tab bar (All 14 / Treat / Bite ...). Link based, so the selected tab lives in the URL. */
export function AdminTabs({ items, active, ariaLabel }: { items: TabItem[]; active: string; ariaLabel: string }) {
  return (
    // Scrolls sideways on a narrow screen instead of pushing the page wider.
    <nav aria-label={ariaLabel} className="flex h-10 w-fit max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-xl bg-(--a-fill) p-1 [scrollbar-width:none]">
      {items.map((item) => {
        const on = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center whitespace-nowrap rounded-lg px-4 text-base font-medium",
              on ? "bg-white text-(--a-ink) shadow-(--a-elev-1)" : "text-(--a-muted) hover:text-(--a-ink)",
            )}
          >
            {item.label}
            {item.count !== undefined ? <span className="ml-1.5">{item.count}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

/** Underlined sub-tabs for the Vouchers page (Uploads / Voucher codes). */
export function ButtonTabs<T extends string>({
  items,
  active,
  onChange,
  ariaLabel,
}: {
  items: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
  ariaLabel: string;
}) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="flex h-10 max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-(--a-fill) p-1 [scrollbar-width:none]">
      {items.map((item) => (
        <button
          key={item.key}
          role="tab"
          type="button"
          aria-selected={item.key === active}
          onClick={() => onChange(item.key)}
          className={cn(
            "inline-flex h-8 cursor-pointer items-center whitespace-nowrap rounded-lg px-4 text-base font-medium",
            item.key === active ? "bg-white text-(--a-ink) shadow-(--a-elev-1)" : "text-(--a-muted) hover:text-(--a-ink)",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
