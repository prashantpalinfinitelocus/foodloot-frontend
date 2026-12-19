import type { RewardTier } from "@/types/rewards";

/** Reward tiers, lowest first (the order of the wallet map, bottom to top). */
export const REWARD_TIERS: readonly RewardTier[] = ["treat", "bite", "feast", "loot"];

/**
 * Points a user needs to reach each tier (PRD v8). The single source of truth for the fallbacks: the site prefers
 * the tiers GET /config returns, and the admin prefers GET /admin/options.
 */
export const TIER_POINTS: Record<RewardTier, number> = { treat: 30, bite: 100, feast: 280, loot: 54600 };

/** Reward cost band of a tier, from its entry points up to just below the next tier (Loot costs exactly its entry). */
export function tierBand(tier: RewardTier): { min: number; max: number } {
  const index = REWARD_TIERS.indexOf(tier);
  const next = REWARD_TIERS[index + 1];
  return { min: TIER_POINTS[tier], max: next ? TIER_POINTS[next] - 1 : TIER_POINTS[tier] };
}
