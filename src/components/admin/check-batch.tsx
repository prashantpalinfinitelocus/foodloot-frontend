"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { batchErrorsCsvAction, cancelBatchAction, publishBatchAction } from "@/actions/admin/vouchers.actions";
import { ADMIN_ROUTES, tierLabel } from "@/constants/admin";
import { batchSummary, checkWord, groupErrors, monthsFromNow, unknownRewards } from "@/lib/admin/batch-check";
import { formatDate, formatNumber } from "@/lib/admin/format";
import { missingDetail } from "@/lib/admin/reward-details";
import { regionsLabel } from "@/lib/admin/vouchers-overview";
import { cn } from "@/lib/utils/cn";
import type { AdminBatch, AdminPartner, AdminReward } from "@/types/admin";

import { AdminButton, AdminLinkButton } from "./button";
import { DataTable, Td, Th } from "./data-table";
import { CheckIcon, DownloadIcon, RefreshIcon } from "./icons";
import { useAdminOptions } from "./options-context";
import { PageHeader } from "./page-header";
import { PartnerLogo } from "./partner-logo";
import { StatusDot } from "./pill";
import { Stepper } from "./stepper";
import { BarLink, StickyBar } from "./sticky-bar";
import { useAdminToast } from "./toast";

interface CheckBatchProps {
  batch: AdminBatch;
  rewards: AdminReward[];
  partners: AdminPartner[];
  /** Today, so "6 months from today" is stable between server and browser. */
  now: string;
}

function Figure({ label, value, note, tone }: { label: string; value: string; note: string; tone?: "red" }) {
  return (
    <div className="flex flex-1 flex-col gap-1 sm:border-l sm:border-(--a-line) sm:px-8 sm:first:border-l-0 sm:first:pl-0">
      <span className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">{label}</span>
      <span className={cn("text-4xl font-bold leading-[1.1] tracking-[-0.96px] sm:text-5xl", tone === "red" && "text-(--a-red)")}>{value}</span>
      <span className="text-xs text-(--a-muted)">{note}</span>
    </div>
  );
}

/** Step 2 of 2 (Figma 08): what is in the file, what needs fixing, sample codes, and the bar that adds them. */
export function CheckBatch({ batch, rewards, partners, now }: CheckBatchProps) {
  const router = useRouter();
  const toast = useAdminToast();
  const options = useAdminOptions();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<"publish" | "cancel" | "csv" | null>(null);
  const staged = batch.status === "staged";
  const labels = Object.fromEntries(options.regions.map((r) => [r.value, r.label]));
  const rewardById = new Map(rewards.map((r) => [r.id, r]));
  const partnerById = new Map(partners.map((p) => [p.id, p]));
  const inFile = batch.rewards.map((line) => ({ line, reward: rewardById.get(line.rewardId) }));
  const missing = inFile.filter(({ reward }) => reward && !reward.detailsComplete);
  const groups = groupErrors(batch.errors);
  const fresh = unknownRewards(batch.errors);
  const batchPartner = partnerById.get(batch.partnerId);
  const newRewardHref = (name: string) => `${ADMIN_ROUTES.newReward}?${new URLSearchParams({ partner: batch.partnerId, name, batch: batch.id }).toString()}`;
  const regions = [...new Set(inFile.flatMap(({ reward }) => reward?.regions ?? []))];
  const firstReward = batch.rewardId || batch.rewards[0]?.rewardId;
  const afterHref = firstReward ? `${ADMIN_ROUTES.vouchers}?reward=${encodeURIComponent(firstReward)}` : ADMIN_ROUTES.vouchers;
  const expiry = batch.samples.map((s) => s.expiresAt).filter(Boolean).sort()[0];
  const nothingToAdd = batch.validRows === 0;

  const publish = () =>
    start(async () => {
      setBusy("publish");
      const r = await publishBatchAction(batch.id);
      setBusy(null);
      if (!r.ok) return toast.error(r.error.message);
      toast.success(`${formatNumber(batch.validRows)} vouchers are live`);
      router.push(batch.rewards.length <= 1 ? `${afterHref}${afterHref.includes("?") ? "&" : "?"}published=${batch.validRows}` : afterHref);
    });

  /** Drops the staged upload (nothing went live) and returns to step 1. */
  const back = () =>
    start(async () => {
      setBusy("cancel");
      const r = await cancelBatchAction(batch.id);
      setBusy(null);
      if (!r.ok) return toast.error(r.error.message);
      router.push(`${ADMIN_ROUTES.addVouchers}${firstReward && batch.rewardId ? `?reward=${encodeURIComponent(firstReward)}` : ""}`);
    });

  const downloadErrors = () =>
    start(async () => {
      setBusy("csv");
      const r = await batchErrorsCsvAction(batch.id);
      setBusy(null);
      if (!r.ok) return toast.error(r.error.message);
      const url = URL.createObjectURL(new Blob([r.data.body], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = r.data.filename;
      a.click();
      URL.revokeObjectURL(url);
    });

  const rewardName = (id: string) => rewardById.get(id)?.offerText ?? batch.rewards.find((r) => r.rewardId === id)?.rewardName ?? "";
  const sampleRows = [
    // Ready and rejected rows are both numbered by their row in the file.
    ...batch.samples.map((s) => ({ key: `r${s.row}`, row: s.row, code: s.code, offer: rewardName(s.rewardId), expiry: formatDate(s.expiresAt), check: "Ready", ok: true })),
    ...batch.errors.slice(0, 2).map((e, i) => ({ key: `e${i}`, row: e.row, code: e.code || "–", offer: "", expiry: "–", check: checkWord(e.reason), ok: false })),
  ].sort((a, b) => a.row - b.row);

  const barText = nothingToAdd ? "Step 2 of 2 · Nothing to add yet. Fix the rows above, then upload the file again." : `Step 2 of 2 · ${batch.rewards.length} reward${batch.rewards.length === 1 ? "" : "s"}, ${formatNumber(batch.validRows)} vouchers.${
    fresh.length ? ` ${fresh[0]?.name}${fresh.length > 1 ? ` and ${fresh.length - 1} more are` : " is"} new: finish ${fresh.length > 1 ? "their" : "its"} details to include ${fresh.length > 1 ? "their" : "its"} vouchers.` : missing.length ? ` ${missing.map(({ reward }) => reward?.offerText).slice(0, 1).join("")}${missing.length > 1 ? ` and ${missing.length - 1} more need` : " needs"} ${missing.every(({ reward }) => reward && missingDetail(reward)?.short.startsWith("Terms")) ? "its terms" : "a card image"}.` : ""
  }`;

  return (
    <>
      <PageHeader
        title="Check the vouchers"
        subtitle={batchSummary(batch, fresh.length > 0)}
        breadcrumb={[{ label: "Vouchers", href: ADMIN_ROUTES.vouchers }, { label: "Add vouchers" }]}
        actions={
          staged ? (
            <AdminButton variant="outline" icon={<RefreshIcon />} onClick={back} loading={pending && busy === "cancel"}>
              Replace file
            </AdminButton>
          ) : undefined
        }
      />
      <Stepper steps={["Reward and file", "Check vouchers"]} current={staged ? 1 : 2} />

      {inFile.length + fresh.length > 0 ? (
        <section aria-label="Rewards in this file" className="flex flex-col rounded-3xl border border-(--a-line)">
          <header className="flex flex-col gap-1 border-b border-(--a-line) px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">Rewards in this file · {inFile.length + fresh.length}</h2>
            <p className="text-xs text-(--a-muted)">
              {nothingToAdd ? "No vouchers ready" : `${formatNumber(batch.validRows)} vouchers in total`}{regions.length ? ` · valid in ${regionsLabel(regions, labels)}` : ""}
            </p>
          </header>
          <ul>
            {inFile.map(({ line, reward }) => {
              const partner = reward ? partnerById.get(reward.partnerId) : undefined;
              const incomplete = reward ? !reward.detailsComplete : false;
              return (
                <li key={line.rewardId} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-(--a-line) px-4 py-4 last:border-b-0 sm:flex-nowrap sm:px-6">
                  <PartnerLogo name={partner?.name ?? line.rewardName} color={partner?.brandColor} logoUrl={partner?.logoUrl} />
                  <div className="flex min-w-[140px] flex-1 flex-col sm:min-w-0">
                    <span className="truncate text-base font-medium leading-[1.3]">{reward?.offerText ?? line.rewardName}</span>
                    <span className="truncate text-xs text-(--a-muted)">
                      {[partner?.name, reward ? tierLabel(reward.tier) : "", incomplete ? "new, filled in from the file" : "already live"].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-base font-bold leading-tight">{formatNumber(line.valid)}</span>
                    <span className="text-xs text-(--a-muted)">vouchers</span>
                  </div>
                  <span className={cn("ml-14 inline-flex h-7 items-center gap-2 rounded-full px-3 text-xs font-medium sm:ml-0", incomplete ? "bg-[rgba(245,163,0,0.16)]" : "bg-(--a-green-soft)")}>
                    <span className={cn("size-2 rounded-full", incomplete ? "bg-(--a-amber)" : "bg-(--a-green)")} aria-hidden />
                    {incomplete && reward ? (missingDetail(reward)?.short ?? "Details missing") : "Ready"}
                  </span>
                  <span className="ml-auto text-right sm:ml-0 sm:w-28">
                    {incomplete && reward ? (
                      <Link href={ADMIN_ROUTES.reward(reward.id)} className="text-base font-medium text-(--a-red)">
                        Finish details
                      </Link>
                    ) : null}
                  </span>
                </li>
              );
            })}
            {fresh.map((item) => (
              <li key={`new-${item.name}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-(--a-line) px-4 py-4 last:border-b-0 sm:flex-nowrap sm:px-6">
                <PartnerLogo name={batchPartner?.name ?? item.name} color={batchPartner?.brandColor} logoUrl={batchPartner?.logoUrl} />
                <div className="flex min-w-[140px] flex-1 flex-col sm:min-w-0">
                  <span className="truncate text-base font-medium leading-[1.3]">{item.name}</span>
                  <span className="truncate text-xs text-(--a-muted)">{[batchPartner?.name, "new, not in your rewards yet"].filter(Boolean).join(" · ")}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-base font-bold leading-tight">{formatNumber(item.rows)}</span>
                  <span className="text-xs text-(--a-muted)">rows not added</span>
                </div>
                <span className="ml-14 inline-flex h-7 items-center gap-2 rounded-full bg-[rgba(245,163,0,0.16)] px-3 text-xs font-medium sm:ml-0">
                  <span className="size-2 rounded-full bg-(--a-amber)" aria-hidden />
                  Needs details
                </span>
                <span className="ml-auto text-right sm:ml-0 sm:w-32">
                  <Link href={newRewardHref(item.name)} className="whitespace-nowrap text-base font-medium text-(--a-red)">
                    Create reward
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Phones: the three figures stack. */}
      <div className="flex flex-col gap-5 sm:flex-row sm:gap-0">
        <Figure label="Ready to add" value={formatNumber(batch.validRows)} note={nothingToAdd ? "No row passed the checks" : "Go live when you add them"} />
        <Figure label="Need fixing" value={formatNumber(batch.errorRows)} note="Skipped. Download, fix and upload again" tone={batch.errorRows > 0 ? "red" : undefined} />
        <Figure label="Valid till" value={expiry ? formatDate(expiry) : "–"} note={expiry ? monthsFromNow(expiry, new Date(now)) : "Each voucher has its own date"} />
      </div>

      {batch.errorRows > 0 ? (
        <section aria-label="What needs fixing" className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="admin-title text-xl">What needs fixing</h2>
            <AdminButton variant="outline" icon={<DownloadIcon />} onClick={downloadErrors} loading={busy === "csv" && pending}>
              Download {formatNumber(batch.errorRows)} rows
            </AdminButton>
          </div>
          <ul className="border-t border-(--a-line)">
            {groups.map((group) => (
              <li key={group.key} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-(--a-line) py-4 sm:flex-nowrap sm:gap-x-6">
                <span className="w-14 text-2xl font-bold text-(--a-red)">{formatNumber(group.count)}</span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-base font-medium leading-[1.3]">{group.title}</span>
                  {group.help ? <span className="text-xs text-(--a-muted)">{group.help}</span> : null}
                </div>
                <span className="ml-[72px] text-xs font-medium sm:ml-0">{group.rows}</span>
              </li>
            ))}
          </ul>
          {batch.errorRows > batch.errors.length ? (
            <p className="text-xs text-(--a-muted)">
              Showing the first {formatNumber(batch.errors.length)} of {formatNumber(batch.errorRows)}. Download the file for all of them.
            </p>
          ) : null}
        </section>
      ) : (
        <p className="text-base text-(--a-muted)">Every row passed the checks.</p>
      )}

      {sampleRows.length > 0 ? (
        <section aria-label="Sample codes" className="flex flex-col gap-2">
          <h2 className="admin-title text-xl">Sample codes</h2>
          <DataTable className="min-w-[640px]">
            <thead>
              <tr>
                <Th className="w-20">Row</Th>
                <Th className="w-[348px]">Voucher code</Th>
                <Th className="w-[256px]">Offer</Th>
                <Th className="w-40">Expiry</Th>
                <Th>Check</Th>
              </tr>
            </thead>
            <tbody>
              {sampleRows.map((r) => (
                <tr key={r.key} className="h-[54px]">
                  <Td className="text-xs text-(--a-muted)">{r.row}</Td>
                  <Td className="font-medium tracking-wide">{r.code}</Td>
                  <Td className="text-xs text-(--a-muted)">{r.offer}</Td>
                  <Td className={cn("text-xs", r.ok ? "text-(--a-muted)" : "text-(--a-red)")}>{r.expiry}</Td>
                  <Td>
                    <StatusDot tone={r.ok ? "green" : "red"}>{r.check}</StatusDot>
                  </Td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </section>
      ) : null}

      {staged ? (
        <StickyBar
          actions={
            <>
              <BarLink onClick={back} disabled={pending}>
                Back
              </BarLink>
              <AdminButton size="sm" icon={<CheckIcon />} onClick={publish} loading={pending && busy === "publish"} disabled={batch.validRows === 0}>
                Add {formatNumber(batch.validRows)} vouchers
              </AdminButton>
            </>
          }
        >
          {barText}
        </StickyBar>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <p className="text-base text-(--a-muted)">This upload is {batch.status === "published" ? "live" : "cancelled"}.</p>
          <AdminLinkButton href={afterHref} variant="outline">
            Back to vouchers
          </AdminLinkButton>
        </div>
      )}
    </>
  );
}
