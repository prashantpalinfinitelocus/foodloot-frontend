import Link from "next/link";

import { ChevronLeftIcon } from "./icons";

export interface Crumb {
  label: string;
  href?: string;
}

/** "‹ Rewards / ₹100 off": the way back, then where you are (Figma 03, 06, 07, 08). */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  const back = [...items].reverse().find((item) => item.href);
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs leading-[1.4] text-(--a-muted)">
      {back?.href ? (
        <Link href={back.href} aria-label={`Back to ${back.label}`} className="flex items-center text-(--a-muted) hover:text-(--a-ink)">
          <ChevronLeftIcon size={16} />
        </Link>
      ) : null}
      <ol className="flex items-center gap-2">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-2">
            {i > 0 ? <span aria-hidden>/</span> : null}
            {item.href ? (
              <Link href={item.href} className="hover:text-(--a-ink)">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-(--a-ink)">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
