"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createVoucherFeedAction, uploadBatchAction } from "@/actions/admin/vouchers.actions";
import { ACCEPTED_VOUCHER_TYPES, ADMIN_ROUTES, MAX_VOUCHER_ROWS } from "@/constants/admin";
import { voucherTemplateCsv, type FilePeek } from "@/lib/admin/file-peek";
import { stageFile } from "@/lib/admin/staged-file";
import { uploadErrorMessage } from "@/lib/admin/upload-error";
import { regionsLabel } from "@/lib/admin/vouchers-overview";
import type { AdminPartner, AdminReward, VoucherFeed } from "@/types/admin";

import { AdminButton } from "./button";
import { FileDropZone } from "./file-drop-zone";
import { Field, SelectInput, TextInput } from "./form";
import { CheckIcon, DownloadIcon } from "./icons";
import { useAdminOptions } from "./options-context";
import { PageHeader } from "./page-header";
import { Segmented } from "./segmented";
import { Stepper } from "./stepper";
import { BarLink, StickyBar } from "./sticky-bar";
import { useAdminToast } from "./toast";
import { FeedFields, FeedList } from "./voucher-feeds";

interface AddVouchersProps {
  rewards: AdminReward[];
  partners: AdminPartner[];
  feeds: VoucherFeed[];
  defaultRewardId?: string;
  initialMode: "file" | "api";
}

const FROM_FILE = "from-file";
const RULES = ["One voucher code per row", "Duplicate codes are skipped", "Vouchers stay valid for 6 months from upload", "Loot sets must add up to exactly ₹9,999"];

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([voucherTemplateCsv()], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "food-loot-vouchers-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

/** Step 1 of 2 (Figma 07 and 07b): the reward, where the vouchers come from, and the file or API link. */
export function AddVouchers({ rewards, partners, feeds, defaultRewardId, initialMode }: AddVouchersProps) {
  const router = useRouter();
  const toast = useAdminToast();
  const options = useAdminOptions();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"file" | "api">(initialMode);
  const [target, setTarget] = useState(rewards.some((r) => r.id === defaultRewardId) ? (defaultRewardId as string) : FROM_FILE);
  const [partnerId, setPartnerId] = useState(rewards.find((r) => r.id === defaultRewardId)?.partnerId ?? partners[0]?.id ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [peek, setPeek] = useState<FilePeek>({});
  const [fileError, setFileError] = useState<string>();
  const [feedUrl, setFeedUrl] = useState("");
  const [feedKey, setFeedKey] = useState("");
  const [feedError, setFeedError] = useState<string>();
  const [codeColumn, setCodeColumn] = useState("");
  const [expiryColumn, setExpiryColumn] = useState("");
  const fromFile = target === FROM_FILE;
  const reward = rewards.find((r) => r.id === target);
  const labels = Object.fromEntries(options.regions.map((r) => [r.value, r.label]));
  const partnerName = (id: string) => partners.find((p) => p.id === id)?.name ?? "";

  const upload = () => {
    setFileError(undefined);
    if (!file) return setFileError("Add a voucher file first.");
    const form = new FormData();
    if (fromFile) form.set("partnerId", partnerId);
    else form.set("rewardId", target);
    form.set("file", file);
    const layout: Record<string, string> = {};
    if (codeColumn.trim()) layout.code = codeColumn.trim();
    if (expiryColumn.trim()) layout.expiry = expiryColumn.trim();
    if (Object.keys(layout).length) form.set("layout", JSON.stringify(layout));
    start(async () => {
      const r = await uploadBatchAction(form);
      if (!r.ok) return setFileError(uploadErrorMessage(r.error.message, file.name));
      await stageFile(r.data.id, file);
      router.push(ADMIN_ROUTES.checkBatch(r.data.id));
    });
  };

  const connect = () =>
    start(async () => {
      setFeedError(undefined);
      const r = await createVoucherFeedAction({ partnerId: reward?.partnerId ?? partnerId, rewardId: reward?.id, name: "", url: feedUrl, accessKey: feedKey });
      if (!r.ok) return setFeedError(r.error.message);
      toast.success("API link connected. New vouchers are checked every hour.");
      setFeedUrl("");
      setFeedKey("");
      router.refresh();
    });

  const barText = mode === "file" ? "Step 1 of 2 · Add the file. Rewards are read from it." : "Step 1 of 2 · Paste the link the partner gave you.";
  const disabled = mode === "file" ? !file || (fromFile && !partnerId) : !feedUrl.trim() || !feedKey.trim();

  return (
    <>
      <PageHeader
        title="Add vouchers"
        subtitle="Add a voucher file or API link. Each row says which reward it is for, so one file can fill several rewards."
        breadcrumb={[{ label: "Vouchers", href: ADMIN_ROUTES.vouchers }, { label: "Add vouchers" }]}
      />
      <Stepper steps={["Reward and file", "Check vouchers"]} current={0} />
      {/* Below 1280px the "Before you upload" rules go under the form. */}
      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,628px)_296px] xl:gap-12">
        <div className="flex flex-col gap-6">
          <Field label="Reward" htmlFor="add-reward" className="w-[360px] max-w-full">
            <SelectInput id="add-reward" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value={FROM_FILE}>
                From the {mode === "file" ? "file" : "feed"}
                {mode === "file" && peek.rewards ? ` · ${peek.rewards} reward${peek.rewards === 1 ? "" : "s"} found` : ""}
              </option>
              {rewards.map((r) => (
                <option key={r.id} value={r.id}>
                  {partnerName(r.partnerId)} · {r.offerText}
                </option>
              ))}
            </SelectInput>
          </Field>
          {fromFile ? (
            <Field label="Partner" htmlFor="add-partner" hint="Each row's reward is matched to this partner's rewards." className="w-[360px] max-w-full">
              <SelectInput id="add-partner" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
          ) : null}
          <div className="flex flex-col gap-2">
            <span className="text-[13px] leading-4 text-(--a-muted)">Region</span>
            <p className="flex flex-wrap items-center gap-2 text-base">
              <span className="inline-flex h-10 items-center rounded-xl bg-(--a-fill) px-4 font-medium">{reward ? regionsLabel(reward.regions, labels) : "Each reward's own regions"}</span>
            </p>
            <p className="text-[13px] leading-4 text-(--a-muted)">Only users in these regions can claim these vouchers. Change them on the reward.</p>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] leading-4 text-(--a-muted)">Vouchers from</span>
            <Segmented
              className="w-fit"
              ariaLabel="Vouchers from"
              value={mode}
              onChange={setMode}
              options={[
                { value: "file", label: "Upload a file" },
                { value: "api", label: "API link" },
              ]}
            />
          </div>

          {mode === "file" ? (
            <>
              <FileDropZone
                file={file}
                onFile={setFile}
                accept={ACCEPTED_VOUCHER_TYPES}
                error={fileError}
                onPeek={setPeek}
                hint={`CSV, Excel or JSON · up to ${MAX_VOUCHER_ROWS.toLocaleString("en-IN")} rows`}
              />
              <details className="group">
                <summary className="w-fit cursor-pointer text-[13px] text-(--a-muted) underline">The partner&apos;s columns are named differently?</summary>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Code column" htmlFor="col-code" hint="e.g. Voucher No">
                    <TextInput id="col-code" value={codeColumn} onChange={(e) => setCodeColumn(e.target.value)} />
                  </Field>
                  <Field label="Expiry column" htmlFor="col-expiry" hint="e.g. Valid Till">
                    <TextInput id="col-expiry" value={expiryColumn} onChange={(e) => setExpiryColumn(e.target.value)} />
                  </Field>
                </div>
              </details>
            </>
          ) : (
            <>
              <FeedFields url={feedUrl} accessKey={feedKey} onUrl={setFeedUrl} onKey={setFeedKey} error={feedError} />
              <FeedList feeds={feeds} partners={partners} rewards={rewards} />
            </>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">Before you upload</h2>
          <ul className="flex flex-col">
            {RULES.map((rule) => (
              <li key={rule} className="flex items-start gap-3 border-b border-(--a-line) py-3 text-base leading-[1.4] first:pt-1 last:border-b-0">
                <CheckIcon size={16} className="mt-1 shrink-0 text-(--a-green)" />
                {rule}
              </li>
            ))}
          </ul>
          <p className="text-xs leading-[1.4] text-(--a-muted)">Use Coca-Cola&apos;s standard QSR format and we fill in the offer, terms, expiry and images for you.</p>
          <AdminButton variant="outline" icon={<DownloadIcon />} onClick={downloadTemplate} className="self-start">
            Download template
          </AdminButton>
        </aside>
      </div>

      <StickyBar
        actions={
          <>
            <BarLink onClick={() => router.push(ADMIN_ROUTES.vouchers)}>Cancel</BarLink>
            <AdminButton size="sm" onClick={mode === "file" ? upload : connect} loading={pending} disabled={disabled} className="min-w-32">
              {mode === "file" ? "Check file" : "Check link"}
            </AdminButton>
          </>
        }
      >
        {barText}
      </StickyBar>
    </>
  );
}
