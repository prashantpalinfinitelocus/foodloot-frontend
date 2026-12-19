import { REWARD_TIERS } from "@/constants/tiers";
import { CATALOGUE_SORTS, type CatalogueSort } from "@/constants/api";
import type { RewardTier } from "@/types/rewards";

import type { CatalogueQuery } from "./catalogue-source";

/** In the order the catalogue lists them, cheapest first. */
export const TIERS: readonly RewardTier[] = REWARD_TIERS;

export const SORT_OPTIONS: readonly { key: CatalogueSort; label: string; hint: string }[] = [
  { key: "value_asc", label: "Value: low to high", hint: "Smallest rewards first" },
  { key: "value_desc", label: "Value: high to low", hint: "Biggest rewards first" },
  { key: "points_asc", label: "Points: fewest first", hint: "What you can get soonest" },
  { key: "points_desc", label: "Points: most first", hint: "Save up for the big ones" },
];

/** Filters shared by the accordion and the per-tier pages (everything but the tier). */
export type SharedFilters = Omit<CatalogueQuery, "tier">;

export const isTier = (value: string | null | undefined): value is RewardTier =>
  TIERS.some((tier) => tier === value);

/** Packs a tier and the active filters into the view id of a per-tier page. */
export function encodeTierView(tier: RewardTier, filters: SharedFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("q", filters.search);
  if (filters.partnerId) params.set("partner", filters.partnerId);
  if (filters.eligible) params.set("eligible", "1");
  if (filters.sort) params.set("sort", filters.sort);
  const rest = params.toString();
  return rest ? `${tier}?${rest}` : tier;
}

export function decodeTierView(id: string | undefined): { tier: RewardTier; filters: SharedFilters } | null {
  if (!id) return null;
  const [tier, rest = ""] = id.split("?", 2);
  if (!isTier(tier)) return null;
  const params = new URLSearchParams(rest);
  const sort = params.get("sort");
  return {
    tier,
    filters: {
      search: params.get("q") || undefined,
      partnerId: params.get("partner") || undefined,
      eligible: params.get("eligible") === "1" || undefined,
      sort: CATALOGUE_SORTS.find((item) => item === sort),
    },
  };
}

export const hasFilters = (filters: SharedFilters): boolean =>
  Boolean(filters.search || filters.partnerId || filters.eligible || filters.sort);

export const offersLabel = (count: number): string => `${count} ${count === 1 ? "offer" : "offers"}`;
