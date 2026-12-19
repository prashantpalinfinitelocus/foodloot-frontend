import "server-only";

import { isPlaceholderEmail, isPlaceholderPhone, SUPPORT_DEFAULTS } from "@/constants/support";
import type { Campaign, CampaignDto } from "@/types/campaign";

import { findSingle } from "./strapi/strapi.service";

const CAMPAIGN_SINGLE = "campaign";

export function toCampaign(dto: CampaignDto): Campaign {
  const cmsPhone = dto.supportPhone?.trim() ?? "";
  const cmsEmail = dto.supportEmail?.trim() ?? "";
  const email = isPlaceholderEmail(cmsEmail) ? SUPPORT_DEFAULTS.email : cmsEmail;
  const phone = isPlaceholderPhone(cmsPhone) ? SUPPORT_DEFAULTS.phone : cmsPhone;
  return {
    name: dto.name?.trim() ?? "",
    tagline: dto.tagline?.trim() ?? "",
    lootAmountInr: dto.lootAmountInr ?? 0,
    lootPoints: dto.lootPoints ?? 0,
    validTill: dto.validTill ?? "",
    dailyCodeLimit: dto.dailyCodeLimit ?? 0,
    support: {
      email,
      phone,
      phoneDial: phone.replace(/[^\d+]/g, ""),
    },
  };
}

export async function getCampaign(): Promise<Campaign> {
  const response = await findSingle<CampaignDto>(CAMPAIGN_SINGLE);
  return toCampaign(response.data);
}
