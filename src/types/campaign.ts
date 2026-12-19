import type { StrapiDocument } from "./strapi";

export interface CampaignDto extends StrapiDocument {
  name?: string | null;
  tagline?: string | null;
  lootAmountInr?: number | null;
  lootPoints?: number | null;
  validTill?: string | null;
  dailyCodeLimit?: number | null;
  supportEmail?: string | null;
  supportPhone?: string | null;
  gtmId?: string | null;
}

export interface Campaign {
  name: string;
  tagline: string;
  lootAmountInr: number;
  lootPoints: number;
  validTill: string;
  dailyCodeLimit: number;
  support: {
    email: string;
    phone: string;
    phoneDial: string;
  };
}
