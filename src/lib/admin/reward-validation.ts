import { REGIONS, TIERS, type Region, type Tier } from "@/constants/admin";
import type { RewardInput } from "@/types/admin";

export type RewardFormValues = Omit<RewardInput, "regions" | "tier"> & { regions: string[]; tier: string };

export interface CostBand {
  min: number;
  max: number;
}

const points = (n: number) => n.toLocaleString("en-IN");

/** "Bite rewards cost 100 to 279 Points", or "Loot rewards cost exactly 54,600 Points". */
export function costBandHint(tier: string, band: CostBand | undefined): string | undefined {
  if (!band) return undefined;
  const name = tier.charAt(0).toUpperCase() + tier.slice(1);
  return band.min === band.max ? `${name} rewards cost exactly ${points(band.min)} Points` : `${name} rewards cost ${points(band.min)} to ${points(band.max)} Points`;
}

/** Mirrors the backend's rules so the form can show a message next to the field before a round trip. */
export function validateReward(values: RewardFormValues, band?: CostBand): { input?: RewardInput; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!values.partnerId) errors.partnerId = "Choose a partner.";
  if (!values.offerText.trim()) errors.offerText = "Add the offer text.";
  if (!(TIERS as readonly string[]).includes(values.tier)) errors.tier = "Choose a tier.";
  if (!Number.isInteger(values.pointsCost)) errors.pointsCost = "Enter the Points cost.";
  else if (values.pointsCost < 1) errors.pointsCost = "Points cost must be at least 1.";
  else if (band && (values.pointsCost < band.min || values.pointsCost > band.max)) errors.pointsCost = `${costBandHint(values.tier, band)}.`;
  if (!Number.isInteger(values.faceValueInr) || values.faceValueInr < 1) errors.faceValueInr = "Enter the voucher value in rupees.";
  if (values.dailyLimit !== undefined && !(values.dailyLimit >= 1)) errors.dailyLimit = "Claims per day must be at least 1.";
  if (values.monthlyLimit !== undefined && !(values.monthlyLimit >= 1)) errors.monthlyLimit = "Claims per month must be at least 1.";
  if (values.imageUrl.trim() && !/^https:\/\/\S+$/i.test(values.imageUrl.trim())) errors.imageUrl = "Use a link starting with https://.";
  const regions = values.regions.filter((r): r is Region => (REGIONS as readonly string[]).includes(r));
  if (regions.length === 0) errors.regions = "Choose where this reward is offered.";
  if (!values.endsAt) errors.endsAt = "Set the end date.";
  else if (values.startsAt && Date.parse(values.endsAt) <= Date.parse(values.startsAt)) errors.endsAt = "End date must be after the start date.";
  if (Object.keys(errors).length) return { errors };
  return {
    errors,
    input: {
      ...values,
      name: values.name.trim() || values.offerText.trim().slice(0, 120),
      offerText: values.offerText.trim(),
      imageUrl: values.imageUrl.trim(),
      tier: values.tier as Tier,
      regions: regions.includes("all") ? ["all"] : regions,
      couponsPerClaim: values.couponsPerClaim || 1,
    },
  };
}

/** The form's fields in page order: the element to focus for each error key and the name the summary uses. */
export const REWARD_FIELD_ORDER: { key: string; elementId: string; label: string }[] = [
  { key: "imageUrl", elementId: "field-imageUrl", label: "Card image" },
  { key: "partnerId", elementId: "partner", label: "Partner" },
  { key: "offerText", elementId: "offer", label: "Offer" },
  { key: "tier", elementId: "tier-label", label: "Tier" },
  { key: "faceValueInr", elementId: "face", label: "Voucher value" },
  { key: "regions", elementId: "field-regions", label: "Region" },
  { key: "pointsCost", elementId: "cost", label: "Points cost" },
  { key: "dailyLimit", elementId: "daily", label: "Claims per day" },
  { key: "monthlyLimit", elementId: "monthly", label: "Claims per month" },
  { key: "startsAt", elementId: "starts", label: "Start date" },
  { key: "endsAt", elementId: "ends", label: "End date" },
];

export interface ErrorSummaryItem {
  key: string;
  elementId: string;
  label: string;
  message: string;
}

/** The errors as a list in page order, for the summary at the top of the form. Unknown keys are kept at the end. */
export function errorSummary(errors: Record<string, string>): ErrorSummaryItem[] {
  const known = REWARD_FIELD_ORDER.filter((f) => errors[f.key]).map((f) => ({ ...f, message: errors[f.key] as string }));
  const extra = Object.keys(errors)
    .filter((key) => !REWARD_FIELD_ORDER.some((f) => f.key === key))
    .map((key) => ({ key, elementId: "", label: key, message: errors[key] as string }));
  return [...known, ...extra];
}
