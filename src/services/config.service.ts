import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import { backendApi } from "@/lib/api/server-api";
import type { CampaignConfig, ConfigDto } from "@/types/config";
import type { RewardTier } from "@/types/rewards";

import { REWARD_TIERS } from "@/constants/tiers";

export function toCampaignConfig(dto: ConfigDto): CampaignConfig {
  const tierPoints: Partial<Record<RewardTier, number>> = {};
  for (const tier of dto.tiers ?? []) {
    const known = REWARD_TIERS.find((key) => key === tier.key);
    if (known && tier.unlock_points >= 0) tierPoints[known] = tier.unlock_points;
  }
  return {
    tierPoints,
    region: dto.region ?? null,
    dailyCodeLimit: dto.daily_code_limit ?? 0,
  };
}

export async function getCampaignConfig(): Promise<CampaignConfig> {
  return toCampaignConfig(await backendApi.get<ConfigDto>(API_ENDPOINTS.config));
}
