"use client";

import { useEffect, useRef, useState } from "react";

import { tierLabel } from "@/constants/admin";
import { periodRange, reportError, reportHref, type ReportSelection } from "@/lib/admin/report-query";
import { cn } from "@/lib/utils/cn";
import type { AdminOptions, AdminPartner, AdminReward } from "@/types/admin";

import { AdminButton } from "./button";
import { DateField, Field, SelectInput } from "./form";
import { ChevronDownIcon, DownloadIcon, FileIcon } from "./icons";

const EMPTY: ReportSelection = { period: "last_7_days", from: "", to: "", partnerId: "", region: "", tier: "", rewardId: "", status: "" };

/** Download report (Figma 01a): a popover under the button with a period, optional filters and one Excel file with a row per voucher. */
export function DownloadReport({ partners, rewards, options, now }: { partners: AdminPartner[]; rewards: AdminReward[]; options: AdminOptions; now?: string }) {
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<ReportSelection>(EMPTY);
  const [showError, setShowError] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const set = (patch: Partial<ReportSelection>) => setSel((s) => ({ ...s, ...patch }));
  const error = reportError(sel);
  const rewardChoices = rewards.filter((r) => !sel.partnerId || r.partnerId === sel.partnerId);
  const today = now ? new Date(now) : new Date();

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <AdminButton size="sm" variant={open ? "soft" : "outline"} icon={<DownloadIcon />} onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}>
        Download report
      </AdminButton>
      {open ? (
        <div
          role="dialog"
          aria-label="Download report"
          className="absolute left-0 top-[calc(100%+8px)] z-30 flex w-[360px] max-w-[calc(100vw-48px)] md:left-auto md:right-0 flex-col gap-4 rounded-3xl border border-(--a-line) bg-white p-6 shadow-[0_12px_32px_rgba(17,17,17,0.16)]"
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold leading-tight">Download report</h2>
            <p className="text-base leading-[1.4] text-(--a-muted)">An Excel file with a row for every voucher in the period.</p>
          </div>
          <div role="radiogroup" aria-label="Period" className="flex flex-col gap-1">
            <span className="text-xs text-(--a-muted)">Period</span>
            {options.reportPeriods.map((p) => {
              const on = sel.period === p.value;
              return (
                <button
                  key={p.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set({ period: p.value })}
                  className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left", on && "bg-[rgba(244,0,9,0.06)]")}
                >
                  <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-(--a-red)" : "border-[rgba(17,17,17,0.32)]")} aria-hidden>
                    {on ? <span className="size-2.5 rounded-full bg-(--a-red)" /> : null}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-base font-medium leading-[1.3]">{p.label}</span>
                    <span className="text-xs text-(--a-muted)">{periodRange(p.value, today)}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {sel.period === "custom" ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label="From" htmlFor="rep-from">
                <DateField id="rep-from" value={sel.from} onChange={(from) => set({ from })} />
              </Field>
              <Field label="To" htmlFor="rep-to" error={showError ? error : undefined}>
                <DateField id="rep-to" value={sel.to} onChange={(to) => set({ to })} invalid={showError && Boolean(error)} />
              </Field>
            </div>
          ) : null}
          <details className="group rounded-xl bg-(--a-fill-soft) px-3 py-2.5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium">
              Filters (optional)
              <ChevronDownIcon size={16} className="text-(--a-muted) transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Brand" htmlFor="rep-brand">
                <SelectInput id="rep-brand" value={sel.partnerId} onChange={(e) => set({ partnerId: e.target.value, rewardId: "" })} className="h-10 text-sm">
                  <option value="">All brands</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Region" htmlFor="rep-region">
                <SelectInput id="rep-region" value={sel.region} onChange={(e) => set({ region: e.target.value })} className="h-10 text-sm">
                  <option value="">All regions</option>
                  {options.regions.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Tier" htmlFor="rep-tier">
                <SelectInput id="rep-tier" value={sel.tier} onChange={(e) => set({ tier: e.target.value })} className="h-10 text-sm">
                  <option value="">All tiers</option>
                  {options.tiers.map((t) => (
                    <option key={t.key} value={t.key}>
                      {tierLabel(t.key)}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Status" htmlFor="rep-status">
                <SelectInput id="rep-status" value={sel.status} onChange={(e) => set({ status: e.target.value })} className="h-10 text-sm">
                  <option value="">All statuses</option>
                  {options.voucherStatuses.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Reward" htmlFor="rep-reward" className="col-span-2">
                <SelectInput id="rep-reward" value={sel.rewardId} onChange={(e) => set({ rewardId: e.target.value })} className="h-10 text-sm">
                  <option value="">All rewards</option>
                  {rewardChoices.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.offerText}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            </div>
          </details>
          <div className="flex items-start gap-3 rounded-xl bg-(--a-fill-soft) px-3 py-3 text-xs leading-[1.4] text-(--a-muted)">
            <FileIcon size={16} className="mt-0.5 shrink-0" />
            <p>Brand, region, tier, reward, voucher code and status, with the claim and Points paid where a voucher was claimed.</p>
          </div>
          {error ? (
            <AdminButton size="sm" onClick={() => setShowError(true)} icon={<DownloadIcon />} className="w-full">
              Download Excel
            </AdminButton>
          ) : (
            <a
              href={reportHref(sel)}
              download
              onClick={() => setOpen(false)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-linear-to-b from-(--a-red-hi) to-(--a-red) px-4 text-base font-medium text-white shadow-(--a-button-raised)"
            >
              <DownloadIcon /> Download Excel
            </a>
          )}
        </div>
      ) : null}
    </div>
  );
}
