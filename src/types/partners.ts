import type { AssetSource } from "@/constants/assets";
import type { PartnerId } from "@/constants/partners";

import type { StrapiDocument, StrapiMedia } from "./strapi";

export interface Partner {
  id: PartnerId;
  name: string;
  brandColor: string;
  redeemUrl: string;
  logo: AssetSource | null;
  /** True when `logo` is a backend link (any https host) rather than a local or content-managed asset. */
  logoRemote?: boolean;
  scene: AssetSource | null;
  food: AssetSource | null;
}

export interface PartnerContentDto extends StrapiDocument {
  slug?: string;
  name?: string;
  brandColor?: string | null;
  redeemUrl?: string | null;
  sortOrder?: number | null;
  partnerId?: string | null;
  logo?: StrapiMedia | null;
  scene?: StrapiMedia | null;
  food?: StrapiMedia | null;
}
