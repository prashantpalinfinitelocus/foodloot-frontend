import type { RewardTier } from "./rewards";

export interface ConfigDto {
  coin_name?: string;
  loot_threshold?: number;
  loot_value_inr?: number;
  daily_code_limit?: number;
  tiers?: { key: string; unlock_points: number }[];
  region?: { group: string; label: string };
  regions?: { group: string; label: string }[];
}

export interface Region {
  group: string;
  label: string;
}

export interface CampaignConfig {
  /** Points a wallet needs for each tier to unlock, lowest tier first. */
  tierPoints: Partial<Record<RewardTier, number>>;
  /** The caller's region as the backend resolved it. */
  region: Region | null;
  dailyCodeLimit: number;
}
