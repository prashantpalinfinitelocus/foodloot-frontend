import "server-only";

import type { AssetSource } from "@/constants/assets";
import { isSvgImage } from "@/lib/media/image-format";
import { getStrapiMediaUrl } from "@/lib/strapi/media";
import type { Partner, PartnerContentDto } from "@/types/partners";
import type { StrapiMedia } from "@/types/strapi";

import { toPartnerId } from "./rewards.service";
import { findMany } from "./strapi/strapi.service";

const PARTNER_CONTENTS = "partner-contents";

/** Size for an SVG whose dimensions Strapi didn't record: square, large enough for any slot (an SVG is sharp at any size). */
const SVG_FALLBACK_SIZE = 512;

function toAsset(media: StrapiMedia | null | undefined): AssetSource | null {
  const src = getStrapiMediaUrl(media?.url);
  if (!src || !media) return null;
  if (media.width && media.height) return { src, width: media.width, height: media.height };
  // PNG or SVG are both fine; only an SVG may come without dimensions.
  return isSvgImage(src, media.mime) ? { src, width: SVG_FALLBACK_SIZE, height: SVG_FALLBACK_SIZE } : null;
}

export function toPartner(dto: PartnerContentDto): Partner | null {
  const id = toPartnerId(dto.partnerId ?? dto.slug);
  if (!id) return null;
  return {
    id,
    name: dto.name?.trim() ?? "",
    brandColor: dto.brandColor ?? "",
    redeemUrl: dto.redeemUrl ?? "",
    logo: toAsset(dto.logo),
    scene: toAsset(dto.scene),
    food: toAsset(dto.food),
  };
}

export async function getPartners(): Promise<Partner[]> {
  const response = await findMany<PartnerContentDto>(PARTNER_CONTENTS, {
    query: { populate: "*", sort: ["sortOrder:asc"], pagination: { pageSize: 100 } },
  });
  return (Array.isArray(response.data) ? response.data : [])
    .map(toPartner)
    .filter((partner): partner is Partner => partner !== null);
}
