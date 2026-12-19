"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { createRewardAction, setPartnerLowStockAction, setRewardPausedAction, updateRewardAction } from "@/actions/admin/rewards.actions";
import { cancelBatchAction, uploadBatchAction } from "@/actions/admin/vouchers.actions";
import { ADMIN_ROUTES, CAMPAIGN, DEFAULT_LOW_STOCK_LEVEL, tierLabel, type Region, type Tier } from "@/constants/admin";
import { cn } from "@/lib/utils/cn";
import { tierBand } from "@/constants/tiers";
import { istDateToEndIso, istDateToStartIso, isoToIstDate } from "@/lib/admin/dates";
import { formatDate, formatNumber } from "@/lib/admin/format";
import { errorSummary, validateReward, type CostBand } from "@/lib/admin/reward-validation";
import { forgetStagedFile, stageFile, stagedFile } from "@/lib/admin/staged-file";
import type { AdminPartner, AdminReward, RewardDisplayStatus } from "@/types/admin";

import { AdminButton } from "./button";
import { DeleteRewardButton } from "./delete-reward-button";
import { AdminSwitch, ChipGroup, DateField, Field, TextArea, TextInput, SelectInput } from "./form";
import { CheckIcon, PauseIcon } from "./icons";
import { ImageRow } from "./image-row";
import { useAdminOptions } from "./options-context";
import { PageHeader } from "./page-header";
import { PartnerLogo } from "./partner-logo";
import { RewardStatusDot } from "./pill";
import { RewardCardPreview } from "./reward-card-preview";
import { Segmented } from "./segmented";
import { BarLink, StickyBar } from "./sticky-bar";
import { useAdminToast } from "./toast";

interface RewardFormProps {
  partners: AdminPartner[];
  reward?: AdminReward;
  defaultPartnerId?: string;
  /** Who last saved the reward and when, from the audit log when the signed-in admin may read it. */
  lastEdit?: { by: string; at: string };
  /** Vouchers waiting on this reward's details, for the subtitle of the finish-details page. */
  heldVouchers?: number;
  /** Set when a voucher file named this reward and it doesn't exist yet: the staged batch to come back to and how many rows are waiting. */
  fromFile?: { batchId: string; name: string; held: number };
}

const num = (v: string): number | undefined => (v.trim() === "" ? undefined : Number(v));
const digits = (v: string) => v.replace(/\D/g, "");

/** A form section: a label and help text on the left (240px), its fields on the right (388px). Figma 03/04. */
function Section({ title, hint, children, side, contentClassName }: { title: string; hint?: string; children: ReactNode; side?: ReactNode; contentClassName?: string }) {
  return (
    <section className="grid grid-cols-1 gap-4 border-b md:grid-cols-[192px_minmax(0,388px)] md:gap-12 border-(--a-line) py-6 last:border-b-0">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-bold leading-[1.4]">{title}</h2>
        {hint ? <p className="text-[13px] leading-[17px] text-(--a-muted)">{hint}</p> : null}
        {side}
      </div>
      <div className={cn("flex flex-col gap-4", contentClassName)}>{children}</div>
    </section>
  );
}

/** "₹100 off on orders above ₹299" has a voucher value of 100: the first rupee amount in the offer, when the admin left the field to us. */
export function deriveFaceValue(offer: string): string {
  const match = offer.match(/(?:₹|rs\.?\s*)\s*([\d,]+)/i);
  const n = match ? Number((match[1] ?? "").replace(/,/g, "")) : 0;
  return n > 0 ? String(n) : "";
}

function displayStatus(reward: AdminReward): RewardDisplayStatus {
  if (!reward.detailsComplete) return "needs_details";
  return reward.apiStatus ?? (reward.status === "paused" ? "paused" : "live");
}

export function RewardForm({ partners, reward, defaultPartnerId, lastEdit, heldVouchers, fromFile }: RewardFormProps) {
  const router = useRouter();
  const toast = useAdminToast();
  const options = useAdminOptions();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** Bumped on each Save that found errors, so the form scrolls to the first one even when the same errors repeat. */
  const [failedSaves, setFailedSaves] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const summary = errorSummary(errors);
  const [partnerId, setPartnerId] = useState(reward?.partnerId ?? defaultPartnerId ?? partners[0]?.id ?? "");
  const [offerText, setOfferText] = useState(reward?.offerText ?? fromFile?.name ?? "");
  const [subtitle, setSubtitle] = useState(reward?.subtitle ?? "");
  const [minimumOrder, setMinimumOrder] = useState(reward?.minimumOrder ?? "");
  const [tier, setTier] = useState<string>(reward?.tier ?? "bite");
  const [regions, setRegions] = useState<Region[]>(reward?.regions ?? ["all"]);
  const [pointsCost, setPointsCost] = useState(reward ? String(reward.pointsCost) : "");
  const [faceValue, setFaceValue] = useState(reward ? String(reward.faceValueInr) : "");
  const [dailyLimit, setDailyLimit] = useState(reward?.dailyLimit ? String(reward.dailyLimit) : "");
  const [monthlyLimit, setMonthlyLimit] = useState(reward?.monthlyLimit ? String(reward.monthlyLimit) : "");
  const [lowStockLevel, setLowStockLevel] = useState(String(reward?.lowStockLevel ?? DEFAULT_LOW_STOCK_LEVEL));
  const [startsAt, setStartsAt] = useState(reward ? isoToIstDate(reward.startsAt) : CAMPAIGN.start);
  const [endsAt, setEndsAt] = useState(reward ? isoToIstDate(reward.endsAt) : CAMPAIGN.end);
  const [terms, setTerms] = useState(reward?.terms ?? "");
  const [imageUrl, setImageUrl] = useState(reward?.imageUrl ?? "");
  const [partnerList, setPartnerList] = useState(partners);
  const [more, setMore] = useState(Boolean(reward && (reward.subtitle || reward.minimumOrder || !(reward.regions.length === 1 && reward.regions[0] === "all"))));

  const tierOption = options.tiers.find((t) => t.key === tier);
  const band: CostBand | undefined = tierOption ? { min: tierOption.minPoints ?? tierBand(tier as Tier).min, max: tierOption.maxPoints ?? tierBand(tier as Tier).max } : undefined;
  const partner = partnerList.find((p) => p.id === partnerId);
  const paused = reward?.status === "paused";
  /** Waiting on its card image: a reward the backend still holds back for details that are not just terms. */
  const finishing = reward !== undefined && !reward.detailsComplete && !reward.imageUrl;
  const termsMissing = reward !== undefined && !reward.detailsComplete && !terms.trim();
  const needsImage = !reward || finishing;
  const imageMissing = !imageUrl.trim();


  /** The reward the file named now exists: check the same file again so its held rows are picked up. Falls back to picking the file again. */
  const continueFile = async (rewardId: string) => {
    if (!fromFile) return;
    const file = await stagedFile(fromFile.batchId);
    if (file) {
      await cancelBatchAction(fromFile.batchId);
      const form = new FormData();
      form.set("partnerId", partnerId);
      form.set("file", file);
      const again = await uploadBatchAction(form);
      if (again.ok) {
        await stageFile(again.data.id, file);
        await forgetStagedFile(fromFile.batchId);
        toast.success(`${fromFile.name} is created. The file is checked again.`);
        return router.push(ADMIN_ROUTES.checkBatch(again.data.id));
      }
    }
    toast.success(`${fromFile.name} is created. Add the file again to attach its vouchers.`);
    router.push(`${ADMIN_ROUTES.addVouchers}?reward=${encodeURIComponent(rewardId)}`);
  };

  const submit = () => {
    const face = faceValue.trim() || deriveFaceValue(offerText);
    const values = {
      partnerId,
      name: offerText,
      tier,
      offerText,
      subtitle,
      minimumOrder,
      faceValueInr: Number(face),
      couponsPerClaim: reward?.couponsPerClaim ?? 1,
      pointsCost: pointsCost.trim() === "" ? Number.NaN : Number(pointsCost),
      dailyLimit: num(dailyLimit),
      monthlyLimit: num(monthlyLimit),
      terms,
      imageUrl,
      regions,
      startsAt: istDateToStartIso(startsAt),
      endsAt: istDateToEndIso(endsAt),
      lowStockLevel: Number(lowStockLevel) || 0,
    };
    const check = validateReward(values, band);
    const found = { ...check.errors };
    if (needsImage && imageMissing) found.imageUrl = "Add the card image.";
    setErrors(found);
    if (found.faceValueInr || found.regions) setMore(true);
    if (Object.keys(found).length) return setFailedSaves((n) => n + 1);
    if (!check.input) return;
    start(async () => {
      const result = reward ? await updateRewardAction(reward.id, values) : await createRewardAction(values);
      if (!result.ok) return toast.error(result.error.message);
      toast.success(finishing ? "Details saved. Its vouchers can go live." : reward ? "Changes saved. They apply to new claims only." : "Reward created. Add its vouchers next.");
      if (reward) return router.refresh();
      if (fromFile) return continueFile(result.data.id);
      router.push(`${ADMIN_ROUTES.addVouchers}?reward=${encodeURIComponent(result.data.id)}`);
    });
  };

  /** Takes the person to the first problem and focuses it, once the "More options" fields it may sit in have rendered. */
  useEffect(() => {
    if (failedSaves === 0) return;
    const first = errorSummary(errors)[0];
    const target = first?.elementId ? document.getElementById(first.elementId) : null;
    const focusable = target?.matches("input,select,textarea,button") ? target : target?.querySelector<HTMLElement>("input,select,textarea,button");
    (focusable ?? target ?? summaryRef.current)?.scrollIntoView({ behavior: "smooth", block: "center" });
    (focusable ?? summaryRef.current)?.focus({ preventScroll: true });
    // Only a new failed Save should move focus, not every edit of the fields.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failedSaves]);

  const jumpTo = (elementId: string) => {
    const target = document.getElementById(elementId);
    const focusable = target?.matches("input,select,textarea,button") ? target : target?.querySelector<HTMLElement>("input,select,textarea,button");
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    focusable?.focus({ preventScroll: true });
  };

  const togglePause = () =>
    reward &&
    start(async () => {
      const result = await setRewardPausedAction(reward.id, !paused);
      if (!result.ok) return toast.error(result.error.message);
      toast.success(paused ? "Reward resumed" : "Reward paused. Users see it as unavailable.");
      router.refresh();
    });

  const toggleLowStock = (value: boolean) =>
    start(async () => {
      const result = await setPartnerLowStockAction(partnerId, value);
      if (!result.ok) return toast.error(result.error.message);
      setPartnerList((list) => list.map((p) => (p.id === partnerId ? { ...p, showLowStock: value } : p)));
      toast.success(value ? `“Only X left” is on for ${partner?.name}` : `“Only X left” is off for ${partner?.name}`);
    });

  const title = reward ? reward.offerText : (fromFile?.name ?? "New reward");
  const subtitleText = fromFile
    ? `New in your file. We filled in what we could. Add the card image and its ${fromFile.held ? `${formatNumber(fromFile.held)} vouchers` : "vouchers"} go live.`
    : finishing
    ? `New in your file. We filled in what we could. Add the card image and its ${heldVouchers ? `${formatNumber(heldVouchers)} vouchers` : "vouchers"} go live.`
    : reward
      ? `${partner?.name ?? ""} · ${tierLabel(reward.tier)} reward. Changes apply to new claims only.`
      : "Fill in what users see on the reward card. Add its vouchers from Vouchers after you create it.";
  const breadcrumb = fromFile
    ? [{ label: "Add vouchers", href: ADMIN_ROUTES.checkBatch(fromFile.batchId) }, { label: "New reward" }]
    : finishing
    ? [{ label: "Add vouchers", href: ADMIN_ROUTES.addVouchers }, { label: "New reward" }]
    : [{ label: "Rewards", href: ADMIN_ROUTES.rewards }, { label: reward ? reward.offerText : "New reward" }];

  const headerActions =
    reward && !finishing ? (
      <>
        <AdminButton variant="outline" size="sm" className="h-[42px]" icon={<PauseIcon />} onClick={togglePause} loading={pending}>
          {paused ? "Resume reward" : "Pause reward"}
        </AdminButton>
        <AdminButton size="sm" className="h-[42px]" icon={<CheckIcon />} onClick={submit} loading={pending}>
          Save changes
        </AdminButton>
      </>
    ) : undefined;

  const barText = fromFile
    ? imageMissing
      ? `Card image is missing. Add it to make ${fromFile.name} live.`
      : "Save the reward to take its vouchers live."
    : finishing
    ? imageMissing
      ? `Card image is missing. Add it to make ${reward?.offerText ?? "the reward"} live.`
      : "Save the reward to take its vouchers live."
    : !reward
      ? imageMissing
        ? "Card image is missing. Add it to create the reward."
        : "Ready to create the reward."
      : "";
  const showBar = !reward || finishing;

  return (
    <>
      <PageHeader size={reward && !finishing ? "md" : "lg"} title={title} subtitle={subtitleText} actions={headerActions} breadcrumb={breadcrumb} />
      {summary.length > 0 ? (
        <div ref={summaryRef} tabIndex={-1} role="alert" aria-label="Problems to fix" className="mb-6 flex flex-col gap-2 rounded-2xl border border-(--a-red) bg-[rgba(244,0,9,0.06)] px-5 py-4 focus:outline-none">
          <p className="text-base font-bold">
            {summary.length === 1 ? "1 thing needs fixing before you can save." : `${summary.length} things need fixing before you can save.`}
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            {summary.map((item) => (
              <li key={item.key}>
                <button type="button" onClick={() => jumpTo(item.elementId)} className="cursor-pointer text-left underline decoration-(--a-red) underline-offset-2">
                  {item.label}: {item.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {/* Below 1280px the "How users see it" preview goes under the form. */}
      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,628px)_296px] xl:gap-12">
        <div className="flex flex-col">
          <Section title="Images" hint="Logo and card image shown to users." contentClassName="min-h-[221px]">
            <div className="flex items-center gap-4 rounded-3xl border border-(--a-line) bg-white p-3 pr-6 shadow-(--a-elev-1)">
              <PartnerLogo name={partner?.name ?? "?"} color={partner?.brandColor} logoUrl={partner?.logoUrl} size="lg" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-base font-medium leading-[1.4]">Logo</span>
                <span className="truncate text-xs leading-[1.4] text-(--a-muted)">Square PNG · 512 × 512</span>
              </div>
              {partner ? (
                <Link href={ADMIN_ROUTES.partner(partner.id)} className="text-base font-medium text-(--a-red)">
                  Replace
                </Link>
              ) : null}
            </div>
            <div id="field-imageUrl"><ImageRow label="Card image" spec="JPG or PNG, 1200 × 800" value={imageUrl} onChange={setImageUrl} required={needsImage} error={errors.imageUrl} /></div>
          </Section>

          <Section
            title="Basics"
            hint="What users see on the reward tile."
            side={
              <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="mt-2 w-fit cursor-pointer text-[13px] font-medium text-(--a-red)">
                {more ? "Fewer options" : "More options"}
              </button>
            }
          >
            <Field label="Partner" htmlFor="partner" error={errors.partnerId}>
              <SelectInput id="partner" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} disabled={Boolean(reward)}>
                {partnerList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Brand heading" htmlFor="brand-heading" hint="The name at the top of the card.">
              <TextInput id="brand-heading" value={partner?.name ?? ""} readOnly className="h-10" />
            </Field>
            <div className="flex flex-col gap-2">
              <span id="tier-label" className="text-[13px] leading-4 text-(--a-muted)">
                Tier
              </span>
              <Segmented className="w-fit" ariaLabel="Tier" options={options.tiers.map((t) => ({ value: t.key, label: tierLabel(t.key) }))} value={tier} onChange={setTier} />
              {errors.tier ? (
                <p role="alert" className="text-xs text-(--a-red)">
                  {errors.tier}
                </p>
              ) : null}
            </div>
            <Field label="Offer shown to users" htmlFor="offer" error={errors.offerText} hint="Keep it short. This is the line on the tile.">
              <TextArea id="offer" value={offerText} maxLength={300} onChange={(e) => setOfferText(e.target.value)} aria-invalid={Boolean(errors.offerText) || undefined} className={errors.offerText ? "border-(--a-red)" : undefined} />
            </Field>
            {more ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Subtitle (optional)" htmlFor="subtitle">
                    <TextInput id="subtitle" value={subtitle} maxLength={120} onChange={(e) => setSubtitle(e.target.value)} />
                  </Field>
                  <Field label="Minimum order (optional)" htmlFor="minimum">
                    <TextInput id="minimum" value={minimumOrder} maxLength={120} onChange={(e) => setMinimumOrder(e.target.value)} />
                  </Field>
                </div>
                <Field label="Voucher value (₹)" htmlFor="face" error={errors.faceValueInr} hint={faceValue.trim() ? undefined : "Left empty, we read it from the offer."}>
                  <TextInput id="face" inputMode="numeric" className="w-[168px]" placeholder={deriveFaceValue(offerText) || undefined} value={faceValue} onChange={(e) => setFaceValue(digits(e.target.value))} invalid={Boolean(errors.faceValueInr)} />
                </Field>
                <div id="field-regions" className="flex flex-col gap-2">
                  <span className="text-[13px] leading-4 text-(--a-muted)">Region</span>
                  <ChipGroup
                    ariaLabel="Regions"
                    value={regions}
                    options={options.regions}
                    onChange={(next) => setRegions(next.includes("all") && !regions.includes("all") ? ["all"] : next.filter((r) => r !== "all"))}
                  />
                  {errors.regions ? (
                    <p role="alert" className="text-[13px] leading-4 text-(--a-red)">
                      {errors.regions}
                    </p>
                  ) : (
                    <p className="text-[13px] leading-4 text-(--a-muted)">Users see and can claim this reward only in these regions.</p>
                  )}
                </div>
              </>
            ) : null}
          </Section>

          <Section title="Cost and limits" hint="How many Points it costs and how often one person can claim it.">
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-3 min-[420px]:[&_label]:whitespace-nowrap">
              <Field label="Points cost" htmlFor="cost" error={errors.pointsCost}>
                <TextInput id="cost" inputMode="numeric" placeholder={band ? (band.min === band.max ? String(band.min) : `${band.min}–${band.max}`) : undefined} value={pointsCost} onChange={(e) => setPointsCost(digits(e.target.value))} invalid={Boolean(errors.pointsCost)} />
              </Field>
              <Field label="Claims per day" htmlFor="daily" error={errors.dailyLimit}>
                <TextInput id="daily" inputMode="numeric" value={dailyLimit} onChange={(e) => setDailyLimit(digits(e.target.value))} />
              </Field>
              <Field label="Claims per month" htmlFor="monthly" error={errors.monthlyLimit}>
                <TextInput id="monthly" inputMode="numeric" value={monthlyLimit} onChange={(e) => setMonthlyLimit(digits(e.target.value))} />
              </Field>
            </div>
            <p className="text-[13px] leading-4 text-(--a-muted)">
              {Number(pointsCost) > 0 ? `Users short of ${formatNumber(Number(pointsCost))} Points see 'N more Points needed'.` : "Users short of Points see 'N more Points needed'."}
            </p>
          </Section>

          <Section title="Stock" hint="Vouchers come from uploads. Stock is only shown when it runs low.">
            <AdminSwitch
              checked={partner?.showLowStock ?? false}
              onChange={toggleLowStock}
              disabled={pending || !partner}
              label="Show ‘Only X left’ when stock is low"
              description={`Applies to every ${partner?.name ?? "partner"} reward`}
            />
            <Field label="Alert me below" htmlFor="low" hint="You get an alert under this number.">
              <TextInput id="low" inputMode="numeric" className="w-[168px]" value={lowStockLevel} onChange={(e) => setLowStockLevel(digits(e.target.value))} />
            </Field>
          </Section>

          <Section title="Dates" hint="The reward shows only between these dates.">
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
              <Field label="Starts" htmlFor="starts" error={errors.startsAt}>
                <DateField id="starts" value={startsAt} onChange={setStartsAt} />
              </Field>
              <Field label="Ends" htmlFor="ends" error={errors.endsAt}>
                <DateField id="ends" value={endsAt} onChange={setEndsAt} invalid={Boolean(errors.endsAt)} />
              </Field>
            </div>
          </Section>

          <Section title="Terms" hint="Shown behind the T&C link on the reward.">
            <TextArea aria-label="Terms" placeholder={reward ? undefined : "Needed before the reward goes live"} value={terms} onChange={(e) => setTerms(e.target.value)} rows={2} />
            {termsMissing ? <p className="text-[13px] leading-4 text-(--a-red)">Add the terms to make this reward live.</p> : null}
          </Section>
        </div>

        <aside className="flex w-full max-w-[420px] flex-col gap-6 xl:sticky xl:top-3 xl:max-w-none">
          <div className="flex flex-col gap-3 rounded-3xl border border-(--a-line) bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">How users see it</p>
            <RewardCardPreview
              showModes={false}
              values={{ partnerName: partner?.name ?? "", logoUrl: partner?.logoUrl ?? "", imageUrl, offer: offerText, subtitle, tier: tier as Tier, pointsCost }}
            />
          </div>
          {reward ? (
            <dl className="flex flex-col text-base" aria-label="Reward status">
              <div className="flex items-center justify-between border-b border-(--a-line) py-3">
                <dt className="text-(--a-muted)">Status</dt>
                <dd>
                  <RewardStatusDot status={displayStatus(reward)} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-(--a-muted)">Last edited</dt>
                <dd className="text-right text-sm font-medium">{lastEdit ? `${lastEdit.by.split("@")[0]}, ${formatDate(lastEdit.at)}` : formatDate(reward.updatedAt)}</dd>
              </div>
              <div className="flex items-center gap-4 pt-2 text-xs">
                <Link href={`${ADMIN_ROUTES.addVouchers}?reward=${encodeURIComponent(reward.id)}`} className="font-medium text-(--a-red)">
                  Add vouchers
                </Link>
                <Link href={ADMIN_ROUTES.history("reward", reward.id)} className="font-medium text-(--a-red)">
                  View history
                </Link>
                <DeleteRewardButton rewardId={reward.id} name={reward.offerText} redirectTo={ADMIN_ROUTES.rewards} link />
              </div>
            </dl>
          ) : partner ? (
            <p className="text-xs text-(--a-muted)">
              Logo or colour wrong?{" "}
              <Link href={ADMIN_ROUTES.partner(partner.id)} className="font-medium text-(--a-red)">
                Edit {partner.name}
              </Link>{" "}
              or{" "}
              <Link href={ADMIN_ROUTES.newPartner} className="font-medium text-(--a-red)">
                add a partner
              </Link>
              .
            </p>
          ) : null}
        </aside>
      </div>

      {showBar ? (
        <StickyBar
          actions={
            <>
              <BarLink onClick={() => (fromFile ? router.push(ADMIN_ROUTES.checkBatch(fromFile.batchId)) : finishing ? router.back() : router.push(ADMIN_ROUTES.rewards))}>{finishing || fromFile ? "Back" : "Cancel"}</BarLink>
              <AdminButton size="sm" onClick={submit} loading={pending} className="min-w-36">
                {finishing || fromFile ? "Save reward" : reward ? "Save changes" : "Create reward"}
              </AdminButton>
            </>
          }
        >
          {barText}
        </StickyBar>
      ) : null}
    </>
  );
}
