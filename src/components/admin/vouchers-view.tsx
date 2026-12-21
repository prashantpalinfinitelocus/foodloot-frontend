/* eslint-disable @next/next/no-img-element -- admin pictures are links on any host */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";

import { setPartnerLowStockAction } from "@/actions/admin/rewards.actions";
import { deleteBatchAction, removeVouchersAction, undoRemovalAction } from "@/actions/admin/vouchers.actions";
import { siteConfig } from "@/config/site";
import { ADMIN_ROUTES, type Region } from "@/constants/admin";
import { formatDate, formatDateTime, formatNumber } from "@/lib/admin/format";
import { missingDetail } from "@/lib/admin/reward-details";
import { buildRemovalPlan, type RemovalScope } from "@/lib/admin/removal";
import { cardSubline, uploadState, uploadSubline, type PartnerCard, type UploadRow } from "@/lib/admin/vouchers-overview";
import { cn } from "@/lib/utils/cn";
import type { AdminOption, AdminPartner, AdminReward, AdminStock, AdminVoucher } from "@/types/admin";

import { AdminButton, AdminLinkButton } from "./button";
import { DataTable, EmptyRow, Td, Th } from "./data-table";
import { DeleteDialog } from "./delete-dialog";
import { Field, TextInput } from "./form";
import { ChevronDownIcon, PlusIcon, RefreshIcon, SearchIcon, TrashIcon } from "./icons";
import { Modal } from "./modal";
import { PageHeader } from "./page-header";
import { PartnerLogo } from "./partner-logo";
import { StatusDot, StatusPill } from "./pill";
import { useAdminToast } from "./toast";

export interface VouchersViewProps {
  region?: Region;
  regionOptions: AdminOption<Region>[];
  cards: PartnerCard[];
  uploads: UploadRow[];
  codes: AdminVoucher[];
  codeTotal: number;
  /** How many codes are on screen now; the next steps are 25 and 50. */
  codeStep: number;
  batchNames: Record<string, string>;
  rewards: AdminReward[];
  partners: AdminPartner[];
  stock: AdminStock[];
  /** Set right after a publish: how many vouchers just went live and for which reward. */
  justPublished?: { count: number; reward?: AdminReward };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The backend sends the uploader as a name or email when it knows one, else a raw admin id, which is no use to read. */
export const uploaderLabel = (uploadedBy: string): string => (uploadedBy && !UUID.test(uploadedBy.trim()) ? uploadedBy : "–");

const RADIO = "admin-check";

function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50", checked ? "bg-(--a-red)" : "bg-[rgba(17,17,17,0.2)]")}
    >
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

function BrandCard({ card, onToggle, busy }: { card: PartnerCard; onToggle: (next: boolean) => void; busy: boolean }) {
  return (
    <article aria-label={card.name} className="flex flex-col overflow-hidden rounded-3xl border border-(--a-line) bg-white shadow-(--a-elev-1)">
      <div className="relative h-28 w-full" style={{ backgroundColor: card.color }}>
        {card.imageUrl ? <img src={card.imageUrl} alt="" className="size-full object-cover" /> : null}
        <PartnerLogo name={card.name} color={card.color} logoUrl={card.logoUrl} size="md" className="absolute left-2 top-2 size-10 border border-white" />
        {card.expiringSoon > 0 ? (
          <span className="absolute right-4 top-4 inline-flex h-8 items-center gap-2 rounded-full bg-white px-3 text-xs font-medium shadow-(--a-elev-1)">
            <span className="size-2 rounded-full bg-(--a-amber)" aria-hidden />
            {formatNumber(card.expiringSoon)} expire in 14 days
          </span>
        ) : null}
      </div>
      <div className="flex flex-col px-6 pb-3 pt-3.5">
        <h2 className="admin-title text-xl leading-tight">{card.name}</h2>
        <p className="flex items-baseline gap-2">
          <span className="text-4xl font-bold leading-9 tracking-[-0.72px]">{formatNumber(card.available)}</span>
          <span className="text-xs text-(--a-muted)">available</span>
        </p>
        <p className="mt-1.5 text-xs text-(--a-muted)">{cardSubline(card)}</p>
      </div>
      <div className="relative flex items-center justify-between border-t border-dashed border-[rgba(17,17,17,0.2)] bg-(--a-fill-soft) px-6 py-[11px]">
        <span aria-hidden className="absolute -left-2.5 -top-2.5 size-5 rounded-full border border-(--a-line) bg-white" />
        <span aria-hidden className="absolute -right-2.5 -top-2.5 size-5 rounded-full border border-(--a-line) bg-white" />
        <span className="text-xs font-medium">Show ‘Only X left’</span>
        <Toggle checked={card.showLowStock} onChange={onToggle} label={`Show Only X left for ${card.name}`} disabled={busy} />
      </div>
    </article>
  );
}

function RowMenu({ row, onRemove, onDelete }: { row: UploadRow; onRemove: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const close = (event: MouseEvent) => !box.current?.contains(event.target as Node) && setOpen(false);
    const esc = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const item = "flex h-[42px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-base font-medium hover:bg-(--a-fill) focus:bg-(--a-fill) focus:outline-none";
  const again = row.rewardId ? `${ADMIN_ROUTES.addVouchers}?reward=${encodeURIComponent(row.rewardId)}` : ADMIN_ROUTES.addVouchers;
  return (
    <div ref={box} className="relative flex justify-end">
      <button type="button" aria-label={`Actions for ${row.fileName}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cn("flex size-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-(--a-muted) hover:bg-(--a-fill)", open && "border-(--a-line) bg-white shadow-(--a-elev-1)")}>
        <span aria-hidden className="text-lg leading-none">···</span>
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-10 z-20 flex w-[232px] flex-col gap-1 rounded-2xl border border-(--a-line) bg-white p-2 shadow-[0_12px_32px_rgba(17,17,17,0.16)]">
          {row.status === "staged" ? (
            <Link role="menuitem" href={ADMIN_ROUTES.checkBatch(row.id)} className={item}>
              Review
            </Link>
          ) : (
            <Link role="menuitem" href={again} className={item}>
              <RefreshIcon size={18} /> Upload again
            </Link>
          )}
          {row.status === "published" ? (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onRemove(); }} className={cn(item, "text-(--a-red)")}>
              <TrashIcon size={18} /> Remove
            </button>
          ) : (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onDelete(); }} className={cn(item, "text-(--a-red)")}>
              <TrashIcon size={18} /> Delete upload
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

function Meter({ available, total }: { available: number; total: number }) {
  const pct = total > 0 ? Math.max(0, Math.min(100, (available / total) * 100)) : 0;
  return (
    <div className="h-2 w-36 overflow-hidden rounded-full bg-(--a-fill)" aria-hidden>
      <div className={cn("h-full rounded-full", available === 0 ? "bg-[#9a9a9a]" : "bg-(--a-red)")} style={{ width: `${Math.max(pct, 5)}%` }} />
    </div>
  );
}

export function VouchersView({ region, regionOptions, cards, uploads, codes, codeTotal, codeStep, batchNames, rewards, partners, stock, justPublished }: VouchersViewProps) {
  const router = useRouter();
  const toast = useAdminToast();
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [single, setSingle] = useState<UploadRow | null>(null);
  const [bulk, setBulk] = useState(false);
  const [scope, setScope] = useState<RemovalScope>("batch");
  const [code, setCode] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [toDelete, setToDelete] = useState<UploadRow | null>(null);
  const [lastRemoval, setLastRemoval] = useState<{ id: string; removed: number } | null>(null);
  const [lowStock, setLowStock] = useState<Record<string, boolean>>({});

  const needle = query.trim().toLowerCase();
  const matching = useMemo(() => (needle ? uploads.filter((u) => `${u.fileName} ${u.offer} ${u.partnerName}`.toLowerCase().includes(needle)) : uploads), [uploads, needle]);
  const [all, setAll] = useState(false);
  const shown = all || needle ? matching : matching.slice(0, 8);
  const chosen = uploads.filter((u) => selected.includes(u.id));
  const chosenUnclaimed = chosen.reduce((sum, u) => sum + u.available, 0);
  const allOn = shown.length > 0 && shown.every((u) => selected.includes(u.id));

  const go = (params: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ region: region, ...params })) if (v) next.set(k, v);
    const qs = next.toString();
    router.push(qs ? `${ADMIN_ROUTES.vouchers}?${qs}` : ADMIN_ROUTES.vouchers);
  };

  const plan = single ? buildRemovalPlan({ upload: single, scope, code, stock, rewards, partners }) : null;
  const canRemove = Boolean(plan?.ref) && (scope !== "partner" || confirmText.trim().toLowerCase() === (plan?.partnerName ?? "").toLowerCase());

  const closeRemove = () => {
    setSingle(null);
    setBulk(false);
    setScope("batch");
    setCode("");
    setConfirmText("");
  };

  const removeOne = () => {
    if (!plan) return;
    start(async () => {
      const r = await removeVouchersAction(plan.scope, plan.ref);
      if (!r.ok) return toast.error(r.error.message);
      toast.success(`${formatNumber(r.data.removed)} vouchers removed. Claimed vouchers stay in My wins.`);
      setLastRemoval({ id: r.data.id, removed: r.data.removed });
      closeRemove();
      setSelected([]);
      router.refresh();
    });
  };

  const removeMany = () =>
    start(async () => {
      for (const upload of chosen) {
        const r = await removeVouchersAction("batch", upload.id);
        if (!r.ok) return toast.error(r.error.message);
      }
      toast.success(`Removed unclaimed vouchers from ${chosen.length} uploads`);
      closeRemove();
      setSelected([]);
      router.refresh();
    });

  const undo = (id: string) =>
    start(async () => {
      const r = await undoRemovalAction(id);
      if (!r.ok) return toast.error(r.error.message);
      toast.success("Removal undone. The vouchers are back.");
      setLastRemoval(null);
      router.refresh();
    });

  const toggleLow = (card: PartnerCard, next: boolean) => {
    setLowStock((m) => ({ ...m, [card.partnerId]: next }));
    start(async () => {
      const r = await setPartnerLowStockAction(card.partnerId, next);
      if (!r.ok) {
        setLowStock((m) => ({ ...m, [card.partnerId]: !next }));
        return toast.error(r.error.message);
      }
      toast.success(next ? `“Only X left” is on for ${card.name}` : `“Only X left” is off for ${card.name}`);
    });
  };

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const nextStep = codeStep === 5 ? 25 : 50;

  return (
    <>
      <PageHeader
        size="md"
        align="center"
        title="Vouchers"
        subtitle={
          <>
            Voucher stock for every reward.
            <br />
            Updated within a minute of each claim.
          </>
        }
        actions={
          <>
            <div className="relative w-full sm:w-auto">
              <label className="flex h-10 w-full items-center sm:w-[192px] gap-2 rounded-xl border border-(--a-line) bg-white pl-4 pr-3 text-base shadow-(--a-elev-1)">
                <span className="text-(--a-muted)">Region</span>
                <select aria-label="Region" value={region ?? ""} onChange={(e) => go({ region: e.target.value || undefined })} className="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-5 font-medium focus:outline-none">
                  <option value="">All India</option>
                  {regionOptions.filter((r) => r.value !== "all").map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={16} className="pointer-events-none absolute right-3 text-(--a-muted)" />
              </label>
            </div>
            <AdminLinkButton href={ADMIN_ROUTES.lookup} variant="outline" size="sm" icon={<SearchIcon />}>
              Look up a voucher
            </AdminLinkButton>
            <AdminLinkButton href={ADMIN_ROUTES.addVouchers} variant="outline" size="sm" icon={<PlusIcon />}>
              Add vouchers
            </AdminLinkButton>
          </>
        }
      />

      {justPublished ? (
        <div role="status" data-testid="published-banner" className="flex flex-col items-start gap-3 rounded-2xl sm:flex-row sm:items-center sm:justify-between sm:gap-4 bg-(--a-green-soft) px-4 py-3">
          <div className="flex flex-col">
            <p className="text-base font-medium text-(--a-green)">
              {formatNumber(justPublished.count)} vouchers are live{justPublished.reward ? ` for ${justPublished.reward.offerText}` : ""}.
            </p>
            {justPublished.reward ? (
              <p className="text-xs text-(--a-muted)">{missingDetail(justPublished.reward)?.sentence ?? "Users can claim it now."}</p>
            ) : null}
          </div>
          {justPublished.reward && !justPublished.reward.detailsComplete ? (
            <AdminLinkButton href={ADMIN_ROUTES.reward(justPublished.reward.id)} variant="soft">
              Add the missing details
            </AdminLinkButton>
          ) : (
            <a href={siteConfig.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-base font-medium text-(--a-red) underline">
              View on website
            </a>
          )}
        </div>
      ) : null}

      {lastRemoval ? (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl bg-(--a-fill) px-4 py-3">
          <p className="text-base">{formatNumber(lastRemoval.removed)} unclaimed vouchers removed.</p>
          <AdminButton variant="soft" onClick={() => undo(lastRemoval.id)} loading={pending}>
            Undo
          </AdminButton>
        </div>
      ) : null}

      {cards.length > 0 ? (
        <section aria-label="Stock by brand" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {cards.map((card) => (
            <BrandCard key={card.partnerId} card={{ ...card, showLowStock: lowStock[card.partnerId] ?? card.showLowStock }} onToggle={(next) => toggleLow(card, next)} busy={pending} />
          ))}
        </section>
      ) : null}

      {selected.length > 0 ? (
        <div role="region" aria-label="Selected uploads" className="flex min-h-[72px] flex-wrap items-center justify-end gap-x-6 gap-y-1 rounded-3xl bg-linear-to-b from-[#2b2b2b] to-[#1c1c1c] py-3 pl-6 pr-3 text-white">
          <p className="w-full text-base font-medium sm:w-auto sm:flex-1">
            {selected.length} upload{selected.length === 1 ? "" : "s"} selected · {formatNumber(chosenUnclaimed)} unclaimed vouchers
          </p>
          <button type="button" onClick={() => setSelected([])} className="cursor-pointer px-4 py-3 text-base font-medium">
            Clear
          </button>
          <AdminButton size="sm" icon={<TrashIcon />} onClick={() => setBulk(true)}>
            Remove {selected.length} upload{selected.length === 1 ? "" : "s"}
          </AdminButton>
        </div>
      ) : (
        <div className="flex justify-end">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (needle && shown.length === 0) router.push(`${ADMIN_ROUTES.lookup}?code=${encodeURIComponent(query.trim())}`);
            }}
            className="relative w-full sm:w-[270px]"
          >
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-(--a-muted)" />
            <input
              type="search"
              aria-label="Search code or upload"
              placeholder="Search code or upload"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 w-full rounded-xl border border-(--a-line) bg-white pl-11 pr-3 text-base shadow-(--a-elev-1) placeholder:text-(--a-muted) focus:border-(--a-ink) focus:outline-none"
            />
          </form>
        </div>
      )}

      <section aria-label="Uploads" className="flex flex-col gap-1">
        <h2 className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">Uploads · {uploads.length} {uploads.length === 1 ? "file" : "files"}</h2>
        <DataTable className="min-w-[740px] table-fixed">
          <thead>
            <tr>
              <Th className="w-10">
                <input type="checkbox" aria-label="Select all uploads" checked={allOn} onChange={() => setSelected(allOn ? [] : shown.map((u) => u.id))} className={RADIO} />
              </Th>
              <Th>Upload</Th>
              <Th className="w-[192px]">Available</Th>
              <Th className="w-[112px]">Expires</Th>
              <Th className="w-[150px]">Status</Th>
              <Th className="w-10 pr-0">
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? <EmptyRow colSpan={6}>{needle ? "No upload matches. Press Enter to look the text up as a voucher code." : "No uploads yet. Add vouchers to get started."}</EmptyRow> : null}
            {shown.map((row) => {
              const state = uploadState(row);
              const on = selected.includes(row.id);
              return (
                <tr key={row.id} className={cn("h-[73px]", on && "bg-[rgba(244,0,9,0.04)] [&>td:first-child]:rounded-l-2xl [&>td:last-child]:rounded-r-2xl")}>
                  <Td className="pr-0">
                    <input type="checkbox" aria-label={`Select ${row.fileName}`} checked={on} onChange={() => toggle(row.id)} className={RADIO} />
                  </Td>
                  <Td>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-base font-medium leading-[1.4]">{row.fileName}</span>
                      <span className="truncate text-xs text-(--a-muted)">{uploadSubline(row)}</span>
                    </div>
                  </Td>
                  <Td>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs leading-none">
                        {formatNumber(row.available)} of {formatNumber(row.total)}
                      </span>
                      <Meter available={row.available} total={row.total} />
                    </div>
                  </Td>
                  <Td className="text-xs text-(--a-muted)">{row.expiresAt ? formatDate(row.expiresAt) : "–"}</Td>
                  <Td>
                    <StatusDot tone={state.tone}>{state.label}</StatusDot>
                  </Td>
                  <Td className="pr-0">
                    <RowMenu row={row} onRemove={() => setSingle(row)} onDelete={() => setToDelete(row)} />
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      </section>

      {!all && !needle && matching.length > 8 ? (
        <button type="button" onClick={() => setAll(true)} className="-mt-4 cursor-pointer self-start text-xs font-medium text-(--a-red)">
          Show all {matching.length} uploads
        </button>
      ) : null}

      <section aria-label="Voucher codes" className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">Voucher codes · {formatNumber(codeTotal)}</h2>
          <p className="text-xs text-(--a-muted)">
            Showing {codes.length} of {formatNumber(codeTotal)}
          </p>
        </div>
        <DataTable className="min-w-[620px] table-fixed">
          <thead>
            <tr>
              <Th>Code</Th>
              {/* Below 1280px the upload's file name is dropped so the code keeps room; looking the code up shows it. */}
              <Th className="hidden w-[208px] xl:table-cell">Upload</Th>
              <Th className="w-[136px]">Expires</Th>
              <Th className="w-[128px]">Status</Th>
              <Th className="w-[192px] pr-0">Claimed</Th>
            </tr>
          </thead>
          <tbody>
            {codes.length === 0 ? <EmptyRow colSpan={5}>No vouchers to show.</EmptyRow> : null}
            {codes.map((v) => (
              <tr key={v.id} className="h-14">
                <Td className="whitespace-nowrap text-base font-medium tracking-wide">{v.code}</Td>
                <Td className="hidden text-xs text-(--a-muted) xl:table-cell">{(v.batchId && batchNames[v.batchId]) || "–"}</Td>
                <Td className="text-xs text-(--a-muted)">{formatDate(v.expiresAt)}</Td>
                <Td>
                  <VoucherDot status={v.status} />
                </Td>
                <Td className="pr-0 text-xs text-(--a-muted)">{v.issuedAt ? formatDateTime(v.issuedAt) : "–"}</Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        <div className="flex flex-col items-start gap-2 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-(--a-muted)">Phone numbers are masked and stored hashed. Look up any code to see its full history.</p>
          {codes.length < codeTotal && codeStep < 50 ? (
            <button type="button" onClick={() => go({ codes: String(nextStep) })} className="cursor-pointer text-xs font-medium text-(--a-red)">
              Show {nextStep}
            </button>
          ) : null}
        </div>
      </section>

      <DeleteDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Delete this upload?"
        description={toDelete ? `“${toDelete.fileName}” was never published, so no user has seen its vouchers. Deleting it can't be undone.` : ""}
        onDelete={() => (toDelete ? deleteBatchAction(toDelete.id) : Promise.resolve({ ok: true as const, data: null }))}
        onDeleted={() => {
          toast.success("Upload deleted");
          setToDelete(null);
          router.refresh();
        }}
      />

      <Modal
        open={single !== null}
        onClose={closeRemove}
        title="Remove unclaimed vouchers?"
        description="Vouchers people already claimed stay in their My wins."
        className="w-[520px]"
        footer={
          <>
            <AdminButton variant="ghost" size="sm" onClick={closeRemove}>
              Cancel
            </AdminButton>
            <AdminButton size="sm" icon={<TrashIcon />} onClick={removeOne} loading={pending} disabled={!canRemove}>
              {plan?.buttonLabel ?? "Remove"}
            </AdminButton>
          </>
        }
      >
        {plan ? (
          <div className="flex flex-col gap-4">
            <div role="radiogroup" aria-label="What to remove" className="flex flex-col gap-2">
              {plan.options.map((option) => (
                <button
                  key={option.scope}
                  type="button"
                  role="radio"
                  aria-checked={scope === option.scope}
                  disabled={option.disabled}
                  onClick={() => setScope(option.scope)}
                  className={cn("flex min-h-[65px] cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left disabled:cursor-not-allowed disabled:opacity-50", scope === option.scope ? "border-2 border-(--a-ink) bg-(--a-fill-soft)" : "border-(--a-line)")}
                >
                  <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border", scope === option.scope ? "border-(--a-ink)" : "border-[rgba(17,17,17,0.32)]")} aria-hidden>
                    {scope === option.scope ? <span className="size-2.5 rounded-full bg-(--a-ink)" /> : null}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-base font-medium leading-[1.3]">{option.title}</span>
                    <span className="truncate text-xs text-(--a-muted)">{option.detail}</span>
                  </span>
                </button>
              ))}
            </div>
            {scope === "code" ? (
              <Field label="Voucher code" htmlFor="remove-code">
                <TextInput id="remove-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste the code to remove" />
              </Field>
            ) : null}
            {scope === "partner" ? (
              <Field label={`Type “${plan.partnerName}” to confirm`} htmlFor="confirm-remove">
                <TextInput id="confirm-remove" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
              </Field>
            ) : null}
            <p className="flex items-start gap-3 text-xs leading-[1.4] text-(--a-muted)">
              <span aria-hidden className="mt-px flex size-4 shrink-0 items-center justify-center rounded-full border border-(--a-muted) text-[10px]">
                i
              </span>
              {plan.note}
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={bulk}
        onClose={closeRemove}
        title={`Remove ${chosen.length} upload${chosen.length === 1 ? "" : "s"}?`}
        description="Vouchers people already claimed stay in their My wins."
        className="w-[520px]"
        footer={
          <>
            <AdminButton variant="ghost" size="sm" onClick={closeRemove}>
              Cancel
            </AdminButton>
            <AdminButton size="sm" icon={<TrashIcon />} onClick={removeMany} loading={pending}>
              Remove {chosen.length} upload{chosen.length === 1 ? "" : "s"}
            </AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2">
            {chosen.map((u) => (
              <li key={u.id} className="flex flex-col rounded-2xl border border-(--a-line) px-4 py-3">
                <span className="text-base font-medium leading-[1.3]">{u.fileName}</span>
                <span className="text-xs text-(--a-muted)">
                  {formatNumber(u.available)} unclaimed{u.offer ? ` · ${u.offer}` : ""}
                  {u.partnerName ? ` · ${u.partnerName}` : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="flex items-start gap-3 text-xs leading-[1.4] text-(--a-muted)">
            <span aria-hidden className="mt-px flex size-4 shrink-0 items-center justify-center rounded-full border border-(--a-muted) text-[10px]">
              i
            </span>
            {formatNumber(chosenUnclaimed)} vouchers leave stock right away. You can undo this for 7 days.
          </p>
        </div>
      </Modal>
    </>
  );
}

function VoucherDot({ status }: { status: AdminVoucher["status"] }): ReactNode {
  const tone = status === "available" ? "green" : status === "removed" ? "red" : status === "reserved" ? "amber" : status === "issued" ? "dark" : "grey";
  if (status === "staged") return <StatusPill status="staged" />;
  return <StatusDot tone={tone}>{status.charAt(0).toUpperCase() + status.slice(1)}</StatusDot>;
}
