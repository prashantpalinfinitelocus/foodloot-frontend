import "server-only";

import { ADMIN_API } from "@/constants/admin";
import { adminApi } from "@/lib/admin/api";
import type { AdminPartner, AdminReward, AdminStock, RewardDisplayStatus, RewardInput, RewardRow } from "@/types/admin";

import {
  toPartner,
  toReward,
  toStock,
  type PartnerDto,
  type RewardDto,
  type StockDto,
} from "./mappers";

export async function listPartners(): Promise<AdminPartner[]> {
  return (await adminApi.get<PartnerDto[]>(ADMIN_API.partners)).map(toPartner);
}

export async function listStock(): Promise<AdminStock[]> {
  return (await adminApi.get<StockDto[]>(ADMIN_API.stock)).map(toStock);
}

export async function listRewards(): Promise<AdminReward[]> {
  return (await adminApi.get<RewardDto[]>(ADMIN_API.rewards)).map(toReward);
}

export async function getReward(id: string): Promise<AdminReward> {
  return toReward(await adminApi.get<RewardDto>(ADMIN_API.reward(id)));
}

/** Joins rewards with their partner and stock, the shape the Rewards table needs. */
export function rewardDisplayStatus(reward: AdminReward, available: number, now = new Date()): RewardDisplayStatus {
  // An unfinished reward is never live, whatever its dates say: mark it as the Overview does (QA RV-02).
  if (!reward.detailsComplete) return "needs_details";
  if (reward.apiStatus) return reward.apiStatus;
  if (reward.status === "paused") return "paused";
  const time = now.getTime();
  if (reward.endsAt && Date.parse(reward.endsAt) <= time) return "ended";
  if (reward.startsAt && Date.parse(reward.startsAt) > time) return "scheduled";
  return available === 0 ? "sold_out" : "live";
}

export function toRewardRows(rewards: AdminReward[], partners: AdminPartner[], stock: AdminStock[], now = new Date()): RewardRow[] {
  const partnerName = new Map(partners.map((p) => [p.id, p.name]));
  const stockByReward = new Map(stock.map((s) => [s.rewardId, s]));
  return rewards.map((reward) => {
    const s = stockByReward.get(reward.id);
    const available = s?.available ?? 0;
    return {
      ...reward,
      partnerName: partnerName.get(reward.partnerId) ?? "",
      stock: available,
      stockLow: s?.low ?? available === 0,
      displayStatus: rewardDisplayStatus(reward, available, now),
    };
  });
}

export async function listRewardRows(): Promise<RewardRow[]> {
  const [rewards, partners, stock] = await Promise.all([listRewards(), listPartners(), listStock()]);
  return toRewardRows(rewards, partners, stock);
}

function toBody(input: RewardInput, now = new Date()) {
  return {
    partner_id: input.partnerId,
    name: input.name,
    tier: input.tier,
    offer_text: input.offerText,
    subtitle: input.subtitle,
    minimum_order: input.minimumOrder,
    face_value_inr: input.faceValueInr,
    coupons_per_claim: input.couponsPerClaim,
    coin_cost: input.pointsCost,
    daily_limit: input.dailyLimit,
    monthly_limit: input.monthlyLimit,
    terms: input.terms,
    image_url: input.imageUrl,
    regions: input.regions,
    starts_at: input.startsAt || now.toISOString(),
    ends_at: input.endsAt,
    low_stock_level: input.lowStockLevel,
  };
}

export async function createReward(input: RewardInput): Promise<AdminReward> {
  return toReward(await adminApi.post<RewardDto>(ADMIN_API.rewards, toBody(input)));
}

export async function updateReward(id: string, input: RewardInput): Promise<AdminReward> {
  return toReward(await adminApi.put<RewardDto>(ADMIN_API.reward(id), toBody(input)));
}

export async function setRewardPaused(id: string, paused: boolean): Promise<AdminReward> {
  const path = paused ? ADMIN_API.rewardPause(id) : ADMIN_API.rewardResume(id);
  return toReward(await adminApi.post<RewardDto>(path));
}

/** The "Only X left" switch belongs to the partner, so it applies to every reward of that partner. */
export async function setPartnerLowStock(partner: AdminPartner, showLowStock: boolean): Promise<AdminPartner> {
  const body = {
    slug: partner.slug,
    name: partner.name,
    logo_url: partner.logoUrl,
    order_url: partner.orderUrl ?? "",
    brand_color: partner.brandColor,
    show_low_stock: showLowStock,
    active: partner.active,
  };
  return toPartner(await adminApi.put<PartnerDto>(`${ADMIN_API.partners}/${encodeURIComponent(partner.id)}`, body));
}

/**
 * DELETE /admin/rewards/:id answers 409 with a message when the reward has been claimed or has live vouchers.
 * `force` (`?force=true`) removes it together with its unclaimed vouchers.
 */
export async function deleteReward(id: string, force = false): Promise<void> {
  await adminApi.post(ADMIN_API.rewardDelete(id), undefined, force ? { query: { force: "true" } } : undefined);
}
