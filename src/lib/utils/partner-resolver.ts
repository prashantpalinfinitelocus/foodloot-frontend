import type { Partner } from "@/types/partners";
import type { LootOption, PartnerId, PartnerInfo, Reward, Win } from "@/types/rewards";

/**
 * Builds `partnerById`. The content list (Strapi) gives local artwork for the partners the site ships with;
 * what the backend sent with rewards and wins (name, logo, colour) wins over it and also covers partners
 * created in the admin, which are not in the content list. An unknown partner never resolves to nothing.
 */
export function createPartnerResolver(partners: Partner[], items: ReadonlyArray<Pick<Reward | Win | LootOption, "partnerId" | "partnerInfo">>): (id: PartnerId) => Partner {
  const byId = new Map(partners.map((partner) => [partner.id, partner]));
  const sent = new Map<PartnerId, PartnerInfo>();
  for (const item of items) if (item.partnerInfo) sent.set(item.partnerId, { ...sent.get(item.partnerId), ...item.partnerInfo });
  return (id) => {
    const local = byId.get(id) ?? { id, name: "", brandColor: "", redeemUrl: "", logo: null, scene: null, food: null };
    const info = sent.get(id);
    if (!info) return local;
    return {
      ...local,
      name: info.name || local.name,
      brandColor: info.brandColor || local.brandColor,
      redeemUrl: info.orderUrl || local.redeemUrl,
      logo: info.logo ? { src: info.logo, width: 110, height: 110 } : local.logo,
      logoRemote: Boolean(info.logo),
    };
  };
}
