import { dayKey, formatRupees } from "@/lib/utils/format";
import type { ClaimDto, EntryDto, RewardDto, WinDto } from "@/types/backend";
import type { LootClaim, PartnerId, Reward, RewardStock, Win } from "@/types/rewards";
import type { Transaction } from "@/types/wallet";

const PARTNER_BY_SLUG: Record<string, PartnerId> = {
  dominos: "dominos",
  mcdonalds: "mcdonalds",
  "wow-momo": "wowMomo",
};

export function partnerIdFromSlug(slug: string): PartnerId | null {
  return PARTNER_BY_SLUG[slug] ?? null;
}

function stockOf(dto: RewardDto): RewardStock {
  if (dto.sold_out) return "soldOut";
  return dto.low_stock ? "few" : "available";
}

export function toReward(dto: RewardDto): Reward | null {
  const partnerId = partnerIdFromSlug(dto.partner.slug);
  if (!partnerId) return null;
  return {
    id: dto.id,
    partnerId,
    tier: dto.tier,
    title: dto.name,
    subtitle: dto.subtitle,
    value: dto.face_value_inr * dto.coupons_per_claim,
    points: dto.coin_cost,
    minimumOrder: dto.minimum_order,
    validTill: dayKey(dto.valid_till),
    stock: stockOf(dto),
  };
}

function lootSlice(tier: string, faceValue: number, title: string, subtitle: string) {
  return tier === "loot"
    ? { title: `${formatRupees(faceValue)} off`, subtitle: "Loot reward · one per order" }
    : { title, subtitle };
}

export function toWin(dto: WinDto): Win | null {
  const partnerId = partnerIdFromSlug(dto.partner_slug);
  if (!partnerId) return null;
  return {
    id: dto.coupon_id,
    rewardId: dto.reward_id,
    partnerId,
    tier: dto.tier,
    ...lootSlice(dto.tier, dto.face_value_inr, dto.reward_name, dto.subtitle),
    code: dto.code,
    ref: dto.reference,
    pointsPaid: dto.points_paid,
    validFrom: dayKey(dto.issued_at),
    validTill: dayKey(dto.expires_at),
  };
}

export function winsFromClaim(dto: ClaimDto, issuedAt: Date = new Date()): Win[] {
  const partnerId = partnerIdFromSlug(dto.reward.partner.slug);
  if (!partnerId) return [];
  return dto.coupons.map((coupon) => ({
    id: coupon.id,
    rewardId: dto.reward.id,
    partnerId,
    tier: dto.reward.tier,
    ...lootSlice(dto.reward.tier, dto.reward.face_value_inr, dto.reward.name, dto.reward.subtitle),
    code: coupon.code,
    ref: dto.reference,
    pointsPaid: dto.reward.coin_cost,
    validFrom: dayKey(issuedAt),
    validTill: dayKey(coupon.expires_at),
  }));
}

export function lootClaimFromWins(wins: Win[], total: number): LootClaim | null {
  const loot = wins.filter((win) => win.tier === "loot");
  const first = loot[0];
  if (!first) return null;
  return {
    partnerId: first.partnerId,
    total,
    rewards: loot,
    validTill: loot.map((win) => win.validTill).sort()[0] ?? first.validTill,
  };
}

export function toTransaction(dto: EntryDto): Transaction {
  const earned = dto.kind === "credit";
  return {
    id: dto.id,
    kind: earned ? "earned" : "spent",
    title: dto.title,
    detail: `Ref ${dto.reference}`,
    points: earned ? dto.amount : -dto.amount,
    at: dto.created_at,
  };
}
