import { REWARD_TIERS } from "@/constants/tiers";
import "server-only";

import { API_ENDPOINTS, type CatalogueSort } from "@/constants/api";
import type { FeaturedBrand } from "@/constants/campaign";
import { PARTNER_IDS, sortPartners } from "@/constants/partners";
import { backendApi } from "@/lib/api/server-api";
import type {
  Catalogue,
  CatalogueCounts,
  CatalogueDto,
  ClaimDto,
  ClaimOutcome,
  LootClaim,
  LootClaimOutcome,
  LootDto,
  LootStatus,
  PartnerOffersDto,
  PartnerId,
  LootOption,
  PartnerInfo,
  Reward,
  RewardDto,
  RewardReasonDto,
  RewardStock,
  RewardTier,
  Win,
  WinDto,
  WinsPage,
  WinsPageDto,
} from "@/types/rewards";

const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

/** A known partner maps to its canonical id; any other partner keeps its backend slug, so it is never dropped. */
export function toPartnerId(slug: string | undefined): PartnerId | undefined {
  const text = slug?.trim();
  if (!text) return undefined;
  const key = normalise(text);
  return PARTNER_IDS.find((id) => normalise(id) === key) ?? text;
}

const httpsOnly = (url: string | undefined): string | undefined => (url && /^https:\/\/\S+$/i.test(url.trim()) ? url.trim() : undefined);

function toPartnerInfo(partner: { name?: string; logo_url?: string; brand_color?: string; order_url?: string } | undefined, fallback?: { name?: string; logo?: string; orderUrl?: string }): PartnerInfo | undefined {
  const name = partner?.name?.trim() || fallback?.name?.trim();
  const logo = partner?.logo_url || fallback?.logo || undefined;
  const orderUrl = httpsOnly(partner?.order_url) ?? httpsOnly(fallback?.orderUrl);
  if (!name && !logo && !partner?.brand_color && !orderUrl) return undefined;
  return { name: name ?? "", logo, brandColor: partner?.brand_color || undefined, orderUrl };
}

const TIERS: readonly RewardTier[] = REWARD_TIERS;

const UNAVAILABLE_LABELS: Partial<Record<RewardReasonDto, string>> = {
  not_started: "Coming soon",
  ended: "Ended",
  paused: "Unavailable",
  limit_reached: "Limit reached",
  loot_claimed: "Claimed",
};

function toStock(dto: RewardDto): RewardStock {
  if (dto.sold_out || dto.reason === "sold_out") return "soldOut";
  if (dto.reason && UNAVAILABLE_LABELS[dto.reason]) return "soldOut";
  return dto.low_stock ? "few" : "available";
}

export function toReward(dto: RewardDto): Reward | null {
  const partnerId = toPartnerId(dto.partner?.slug);
  if (!partnerId || !TIERS.includes(dto.tier)) {
    console.warn(`[rewards] skipped reward ${dto.id}: no partner slug "${dto.partner?.slug}" or unknown tier "${dto.tier}"`);
    return null;
  }
  return {
    id: dto.id,
    partnerId,
    partnerRef: dto.partner?.id || undefined,
    partnerInfo: toPartnerInfo(dto.partner),
    imageUrl: dto.image_url || undefined,
    tier: dto.tier,
    title: dto.name ?? dto.offer_text ?? "",
    subtitle: dto.subtitle ?? "",
    value: dto.face_value_inr ?? 0,
    points: dto.coin_cost ?? 0,
    minimumOrder: dto.minimum_order ?? "",
    validTill: dto.valid_till ?? "",
    stock: toStock(dto),
    unavailableLabel: dto.reason ? UNAVAILABLE_LABELS[dto.reason] : undefined,
    offerText: dto.offer_text || undefined,
    terms: dto.terms || undefined,
  };
}

export function toWin(dto: WinDto): Win | null {
  const partnerId = toPartnerId(dto.partner_slug);
  const tier = TIERS.find((item) => item === dto.tier) ?? "bite";
  if (!partnerId) {
    console.warn(`[rewards] skipped win ${dto.coupon_id}: unknown partner "${dto.partner_slug}"`);
    return null;
  }
  return {
    id: dto.coupon_id,
    rewardId: dto.reward_id ?? "",
    partnerId,
    partnerInfo: toPartnerInfo(undefined, { name: dto.partner_name, logo: dto.partner_logo, orderUrl: dto.partner_order_url }),
    tier,
    title: dto.reward_name ?? dto.offer_text ?? "",
    subtitle: dto.subtitle ?? "",
    terms: dto.terms || undefined,
    code: dto.code,
    ref: dto.reference ?? "",
    pointsPaid: dto.points_paid ?? 0,
    validFrom: dto.issued_at ?? "",
    validTill: dto.expires_at ?? "",
  };
}

const present = <T>(item: T | null): item is T => item !== null;

export const PAGE_SIZE = 20;

const MAX_ITEMS = 1000;
const FULL_PAGE_SIZE = 200;

async function loadAllPages<T>(
  loadPage: (page: number, pageSize: number) => Promise<{ items: T[]; total?: number }>,
): Promise<T[]> {
  const all: T[] = [];
  const maxPages = Math.ceil(MAX_ITEMS / FULL_PAGE_SIZE);
  for (let page = 1; page <= maxPages; page += 1) {
    const { items, total } = await loadPage(page, FULL_PAGE_SIZE);
    all.push(...items);
    if (items.length < FULL_PAGE_SIZE || all.length >= (total ?? all.length)) break;
  }
  return all;
}

function hasMoreAfter(page: number, pageSize: number, received: number, total: number | undefined): boolean {
  return total !== undefined ? page * pageSize < total : received === pageSize;
}

export interface CatalogueFilters {
  partnerId?: string;
  tier?: RewardTier;
  eligible?: boolean;
  sort?: CatalogueSort;
  search?: string;
}

const CATALOGUE_SEARCH_PARAM = "search";

export async function getCatalogue(filters: CatalogueFilters = {}, page = 1): Promise<Catalogue> {
  const pageSize = PAGE_SIZE;
  const dto = await backendApi.get<CatalogueDto>(API_ENDPOINTS.rewards.list, {
    query: {
      partner_id: filters.partnerId,
      tier: filters.tier,
      eligible: filters.eligible,
      sort: filters.sort,
      [CATALOGUE_SEARCH_PARAM]: filters.search,
      page,
      page_size: pageSize,
    },
  });
  const items = dto.rewards ?? [];
  return {
    rewards: items.map(toReward).filter(present),
    balance: dto.balance ?? 0,
    page,
    total: dto.total ?? items.length,
    hasMore: hasMoreAfter(page, pageSize, items.length, dto.total),
  };
}

async function countTier(tier: RewardTier): Promise<number> {
  const dto = await backendApi.get<CatalogueDto>(API_ENDPOINTS.rewards.list, {
    query: { tier, page: 1, page_size: 1 },
  });
  return dto.total ?? (dto.rewards ?? []).length;
}

/**
 * Offers per tier. Treat is the newest tier: a backend that rejects it counts it as empty (so it stays hidden)
 * instead of losing every count.
 */
export async function getCatalogueCounts(): Promise<Omit<CatalogueCounts, "all">> {
  const [treat, bite, feast, loot] = await Promise.all([
    countTier("treat").catch((error: unknown) => {
      console.warn("[rewards] couldn't count Treat rewards", error);
      return 0;
    }),
    countTier("bite"),
    countTier("feast"),
    countTier("loot"),
  ]);
  return { treat, bite, feast, loot };
}

export async function getReward(rewardId: string): Promise<Reward | null> {
  return toReward(await backendApi.get<RewardDto>(API_ENDPOINTS.rewards.detail(rewardId)));
}

export async function getHomePartners(): Promise<FeaturedBrand[]> {
  const items = await backendApi.get<PartnerOffersDto[]>(API_ENDPOINTS.rewards.homePartners, {
    query: { offers_per_partner: 1 },
  });
  const brands = (Array.isArray(items) ? items : []).flatMap((item) => {
    const id = toPartnerId(item.partner?.slug);
    if (!id) return [];
    return [
      {
        id,
        partnerRef: item.partner?.id || undefined,
        name: item.partner?.name ?? "",
        offerCount: item.offer_count ?? 0,
        logo: null,
        logoUrl: item.partner?.logo_url || undefined,
        brandColor: item.partner?.brand_color || undefined,
      },
    ];
  });
  return sortPartners(brands);
}

export async function getWins(page = 1): Promise<WinsPage> {
  const pageSize = PAGE_SIZE;
  const dto = await backendApi.get<WinsPageDto>(API_ENDPOINTS.rewards.wins, {
    query: { page, page_size: pageSize },
  });
  const items = dto.items ?? [];
  return {
    wins: items.map(toWin).filter(present),
    page,
    total: dto.total ?? items.length,
    hasMore: hasMoreAfter(page, pageSize, items.length, dto.total),
  };
}

export async function getAllWins(): Promise<Win[]> {
  const wins = await loadAllPages(async (page, pageSize) => {
    const dto = await backendApi.get<WinsPageDto>(API_ENDPOINTS.rewards.wins, {
      query: { page, page_size: pageSize },
    });
    return { items: dto.items ?? [], total: dto.total };
  });
  return wins.map(toWin).filter(present);
}

function toClaimWins(dto: ClaimDto, fallbackRewardId: string): Win[] {
  const reward = dto.reward;
  const partnerId = toPartnerId(reward?.partner?.slug);
  if (!partnerId) return [];
  const tier = TIERS.find((item) => item === reward?.tier) ?? "bite";
  const issuedAt = new Date().toISOString();

  return (dto.coupons ?? []).map((coupon, index) => ({
    id: coupon.id,
    rewardId: reward?.id ?? fallbackRewardId,
    partnerId,
    partnerInfo: toPartnerInfo(reward?.partner),
    tier,
    title: reward?.name ?? reward?.offer_text ?? "",
    subtitle: reward?.subtitle ?? "",
    terms: reward?.terms || undefined,
    code: coupon.code,
    ref: dto.reference ?? "",
    pointsPaid: index === 0 ? (reward?.coin_cost ?? 0) : 0,
    validFrom: issuedAt,
    validTill: coupon.expires_at ?? reward?.valid_till ?? "",
  }));
}

export async function claimReward(rewardId: string, idempotencyKey: string): Promise<ClaimOutcome> {
  const dto = await backendApi.post<ClaimDto>(API_ENDPOINTS.rewards.claim(rewardId), undefined, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return { wins: toClaimWins(dto, rewardId), balance: dto.balance ?? 0 };
}

export async function getLoot(): Promise<LootStatus> {
  const dto = await backendApi.get<LootDto>(API_ENDPOINTS.loot.page);
  const options = (dto.options ?? []).flatMap((option): LootOption[] => {
    const partnerId = toPartnerId(option.partner?.slug);
    if (!partnerId) return [];
    return [
      {
        partnerId,
        partnerInfo: toPartnerInfo(option.partner),
        imageUrl: option.image_url || undefined,
        count: option.coupons_per_claim ?? 1,
        faceValueInr: option.face_value_inr ?? 0,
        validTill: option.valid_till ?? "",
      },
    ];
  });
  const partners = options.map((option) => option.partnerId);
  return {
    options,
    unlocked: Boolean(dto.unlocked),
    alreadyClaimed: Boolean(dto.already_claimed),
    threshold: dto.threshold ?? 0,
    valueInr: dto.value_inr ?? 0,
    partners: [...new Set(partners)],
  };
}

export function lootClaimFromWins(status: LootStatus, wins: Win[]): LootClaim | null {
  if (!status.alreadyClaimed) return null;
  const lootWins = wins.filter((win) => win.tier === "loot");
  const [first] = lootWins;
  if (!first) return null;
  const rewards = lootWins.filter((win) => win.partnerId === first.partnerId);
  return {
    partnerId: first.partnerId,
    total: status.valueInr,
    rewards,
    validTill: latestExpiry(rewards),
  };
}

function latestExpiry(wins: Win[]): string {
  return wins.map((win) => win.validTill).filter(Boolean).sort().at(-1) ?? "";
}

export class LootPartnerUnavailableError extends Error {
  constructor(public readonly partnerId: PartnerId) {
    super(`No Loot option for partner ${partnerId}`);
    this.name = "LootPartnerUnavailableError";
  }
}

export async function claimLoot(partnerId: PartnerId, idempotencyKey: string): Promise<LootClaimOutcome> {
  const loot = await backendApi.get<LootDto>(API_ENDPOINTS.loot.page);
  const option = (loot.options ?? []).find((item) => toPartnerId(item.partner?.slug) === partnerId);
  if (!option?.partner?.id) throw new LootPartnerUnavailableError(partnerId);

  const dto = await backendApi.post<ClaimDto>(
    API_ENDPOINTS.loot.claim,
    { partner_id: option.partner.id },
    { headers: { "Idempotency-Key": idempotencyKey } },
  );

  const rewards = toClaimWins(dto, option.id);
  const claim: LootClaim = {
    partnerId,
    // The whole Loot: `face_value_inr` is the value of one of its coupons.
    total: loot.value_inr || (dto.reward?.face_value_inr ?? 0) * Math.max(1, rewards.length),
    rewards,
    validTill: latestExpiry(rewards),
  };
  return { loot: claim, balance: dto.balance ?? loot.balance ?? 0 };
}
