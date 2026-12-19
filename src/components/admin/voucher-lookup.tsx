"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";

import { lookupVoucherAction } from "@/actions/admin/vouchers.actions";
import { tierLabel } from "@/constants/admin";
import { formatDate, formatDateTime, formatNumber } from "@/lib/admin/format";
import { regionsLabel } from "@/lib/admin/vouchers-overview";
import { cn } from "@/lib/utils/cn";
import type { AdminPartner, AdminReward, VoucherLookup } from "@/types/admin";

import { AdminButton } from "./button";
import { CloseIcon, LockIcon, SearchIcon } from "./icons";
import { useAdminOptions } from "./options-context";
import { PartnerLogo } from "./partner-logo";
import { StatusDot } from "./pill";

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-(--a-line) py-4 pr-4">
      <dt className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">{label}</dt>
      <dd className="text-base font-medium leading-[1.3] [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

const MEANINGS: [string, string, "green" | "amber" | "dark" | "grey" | "red"][] = [
  ["Available", "Ready to be claimed", "green"],
  ["Reserved", "Held while a claim goes through", "amber"],
  ["Issued", "Given to a user, in their My wins", "dark"],
  ["Expired", "Past its date, never given out", "grey"],
  ["Removed", "Taken out of stock", "red"],
];

const TONE = { available: "green", reserved: "amber", issued: "dark", expired: "grey", removed: "red", staged: "amber" } as const;

/** Look up a voucher (Figma 06): one big field, then the voucher's card with its history beside it. */
export function VoucherLookupForm({ partners = [], rewards = [], initialCode = "" }: { partners?: AdminPartner[]; rewards?: AdminReward[]; initialCode?: string }) {
  const options = useAdminOptions();
  const labels = Object.fromEntries(options.regions.map((r) => [r.value, r.label]));
  const [code, setCode] = useState(initialCode);
  const [results, setResults] = useState<VoucherLookup[] | null>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const ran = useRef(false);

  const run = (value: string) =>
    start(async () => {
      setError(undefined);
      const r = await lookupVoucherAction(value);
      if (!r.ok) {
        setResults(null);
        return setError(r.error.code === "NOT_FOUND" ? "No voucher with that code." : r.error.message);
      }
      setResults(r.data);
    });

  useEffect(() => {
    if (initialCode && !ran.current) {
      ran.current = true;
      run(initialCode);
    }
    // Runs once for a code that arrived in the link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(code);
  };

  return (
    <div className="flex flex-col gap-8">
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start" role="search">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-5 top-4 text-(--a-ink)" size={24} />
          <input
            aria-label="Voucher code"
            placeholder="Paste a voucher code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-invalid={Boolean(error) || undefined}
            className={cn("h-14 w-full rounded-2xl border bg-white pl-14 pr-12 text-xl font-medium tracking-wide shadow-(--a-elev-1) placeholder:font-normal placeholder:tracking-normal placeholder:text-(--a-muted) focus:border-2 focus:border-(--a-ink) focus:outline-none", error ? "border-(--a-red)" : "border-(--a-line)")}
          />
          {code ? (
            <button type="button" aria-label="Clear" onClick={() => { setCode(""); setResults(null); setError(undefined); }} className="absolute right-4 top-4 cursor-pointer text-(--a-muted)">
              <CloseIcon />
            </button>
          ) : null}
          {error ? (
            <p role="alert" className="mt-2 text-xs text-(--a-red)">
              {error}
            </p>
          ) : null}
        </div>
        <AdminButton type="submit" size="sm" loading={pending} className="h-[42px] w-full shrink-0 sm:mt-[7px] sm:w-auto sm:self-start">
          Look up
        </AdminButton>
      </form>
      {results?.length === 0 ? <p className="text-base text-(--a-muted)">No voucher with that code.</p> : null}
      {results?.map((hit) => {
        const reward = rewards.find((r) => r.name === hit.rewardName || r.offerText === hit.rewardName);
        const partner = partners.find((p) => p.name === hit.partner);
        const cells: [string, string][] = [
          ["Voucher code", hit.voucher.code],
          ...(hit.batch ? ([["Upload", hit.batch.fileName]] as [string, string][]) : []),
          ...(hit.batch ? ([["Uploaded", formatDate(hit.batch.uploadedAt)]] as [string, string][]) : []),
          ["Expires", formatDate(hit.expiresAt)],
          ...(reward ? ([["Valid in", regionsLabel(reward.regions, labels)]] as [string, string][]) : []),
          ...(hit.userMobile ? ([["Issued to", hit.userMobile]] as [string, string][]) : []),
          ...(hit.issuedAt ? ([["Issued on", formatDateTime(hit.issuedAt)]] as [string, string][]) : []),
          ...(hit.pointsPaid !== undefined ? ([["Points paid", formatNumber(hit.pointsPaid)]] as [string, string][]) : []),
          ...(hit.claimId ? ([["Claim ID", hit.claimId]] as [string, string][]) : []),
          ...(hit.lootSetId ? ([["Loot set", hit.lootSetId]] as [string, string][]) : []),
        ];
        return (
          <article key={hit.voucher.id} className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,628px)_296px] xl:gap-12">
            <div className="flex flex-col">
              <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-(--a-line) pb-4">
                <PartnerLogo name={hit.partner} color={partner?.brandColor} logoUrl={partner?.logoUrl} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h2 className="text-xl font-bold leading-tight sm:truncate sm:text-2xl">{hit.rewardName}</h2>
                  <p className="text-xs text-(--a-muted)">
                    {hit.partner}
                    {reward ? ` · ${tierLabel(reward.tier)} reward` : ""}
                  </p>
                </div>
                <StatusDot tone={TONE[hit.status]}>{hit.status.charAt(0).toUpperCase() + hit.status.slice(1)}</StatusDot>
              </header>
              <dl className="grid w-[592px] max-w-full grid-cols-2">
                {cells.map(([label, value]) => (
                  <Cell key={label} label={label} value={value} />
                ))}
              </dl>
              <p className="flex items-center gap-2 pt-4 text-xs text-(--a-muted)">
                <LockIcon size={14} /> Phone numbers are masked and stored hashed.
              </p>
            </div>
            <section aria-label="History" className="flex flex-col gap-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">History</h3>
              <ol className="flex flex-col">
                {hit.history.map((event, i) => {
                  const last = i === hit.history.length - 1;
                  return (
                    <li key={`${event.status}-${event.at}-${i}`} className="relative flex gap-3 pb-5 last:pb-0">
                      {!last ? <span className="absolute left-[4px] top-4 h-[calc(100%-8px)] w-0.5 bg-(--a-line)" aria-hidden /> : null}
                      <span className={cn("mt-2 size-2.5 shrink-0 rounded-full", last && hit.status !== "available" ? "bg-(--a-red)" : "bg-(--a-ink)")} aria-hidden />
                      <div className="flex flex-col">
                        <span className={cn("text-base font-medium leading-[1.3]", last && hit.status !== "available" && "text-(--a-red)")}>{event.label}</span>
                        <span className="text-xs text-(--a-muted)">
                          {formatDateTime(event.at)}
                          {event.note ? ` · ${event.note}` : ""}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <p className="pt-2 text-xs text-(--a-muted)">Use at the restaurant is not tracked.</p>
            </section>
          </article>
        );
      })}
      <section aria-label="What each status means" className="flex flex-col gap-3">
        <h2 className="admin-title text-xl">What each status means</h2>
        <ul className="grid grid-cols-2 gap-y-4 border-t border-(--a-line) pt-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-y-0">
          {MEANINGS.map(([name, text, tone]) => (
            <li key={name} className="flex flex-col gap-1 pr-3 lg:border-l lg:pr-0 lg:border-(--a-line) lg:pl-4 lg:first:border-l-0 lg:first:pl-0">
              <StatusDot tone={tone}>{name}</StatusDot>
              <span className="text-xs text-(--a-muted)">{text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
