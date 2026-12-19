"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import type { AdminPartner } from "@/types/admin";

import { FilterIcon, SearchIcon } from "./icons";

/** Search, partner and region filters. They write to the URL so the server page does the filtering. */
export function RewardsToolbar({ partners, regions, summary }: { partners: AdminPartner[]; regions: { value: string; label: string }[]; summary?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    router.replace(`${pathname}?${next.toString()}`);
  };

  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const timer = setTimeout(() => update("q", q.trim()), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const select = "h-10 w-full cursor-pointer appearance-none truncate rounded-xl border border-(--a-line) bg-white pl-10 pr-4 text-base font-medium text-(--a-ink) shadow-(--a-elev-1)";

  return (
    // Phones: search on its own row, the two filters side by side under it, the count last.
    <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
      <div className="relative w-full sm:min-w-[190px] sm:max-w-[240px] sm:flex-1">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-(--a-muted)" />
        <input
          type="search"
          aria-label="Search rewards"
          placeholder="Search rewards"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          className="h-10 w-full rounded-xl border border-(--a-line) bg-white pl-10 pr-4 text-base text-(--a-ink) placeholder:text-(--a-muted) focus:border-(--a-ink) focus:outline-none"
        />
      </div>
      <div className="relative min-w-0 flex-1 sm:w-[164px] sm:flex-none">
        <FilterIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
        <select aria-label="Partner" className={select} value={params.get("partner") ?? ""} onChange={(e) => update("partner", e.target.value)}>
          <option value="">All partners</option>
          {partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="relative min-w-0 flex-1 sm:w-[164px] sm:flex-none">
        <FilterIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
        <select aria-label="Region" className={select} value={params.get("region") ?? ""} onChange={(e) => update("region", e.target.value)}>
          <option value="">All regions</option>
          {regions.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>
      {summary ? <p className="w-full text-xs leading-[1.4] text-(--a-muted) sm:ml-auto sm:w-[140px] sm:shrink-0 sm:text-right">{summary}</p> : null}
    </div>
  );
}
