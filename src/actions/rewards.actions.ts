"use server";

import { REWARD_TIERS } from "@/constants/tiers";
import { CATALOGUE_SORTS } from "@/constants/api";
import { isApiError } from "@/lib/api/server-api";
import {
  claimLoot,
  claimReward,
  getCatalogue,
  getWins,
  getReward,
  LootPartnerUnavailableError,
  type CatalogueFilters,
} from "@/services/rewards.service";
import type { ActionResult } from "@/types/action";
import type {
  Catalogue,
  ClaimErrorCode,
  ClaimOutcome,
  LootClaimOutcome,
  PartnerId,
  Reward,
  RewardTier,
  WinsPage,
} from "@/types/rewards";

const MESSAGES: Record<ClaimErrorCode, string> = {
  SOLD_OUT: "Currently unavailable. The last reward was claimed.",
  NOT_ENOUGH_POINTS: "You don't have enough Points for this reward yet.",
  ALREADY_CLAIMED: "You've already claimed your Loot.",
  LIMIT_REACHED: "You've claimed this reward as many times as allowed.",
  UNAVAILABLE: "This reward isn't available right now.",
  CAMPAIGN_ENDED: "Food Loot has ended. New claims are closed, but your rewards are still in My wins.",
  SESSION_EXPIRED: "Your session has expired. Please log in again.",
  SERVICE_ERROR: "We couldn't claim this reward. Please try again.",
};

const fail = (code: ClaimErrorCode) => ({ ok: false as const, error: { code, message: MESSAGES[code] } });

const CONFLICTS: Record<string, ClaimErrorCode> = {
  SOLD_OUT: "SOLD_OUT",
  LOOT_LOCKED: "NOT_ENOUGH_POINTS",
  LOOT_ALREADY_CLAIMED: "ALREADY_CLAIMED",
  INSUFFICIENT_COINS: "NOT_ENOUGH_POINTS",
  CLAIM_LIMIT_REACHED: "LIMIT_REACHED",
  REWARD_UNAVAILABLE: "UNAVAILABLE",
  CAMPAIGN_ENDED: "CAMPAIGN_ENDED",
};

const IDEMPOTENCY_KEY = /^[A-Za-z0-9-]{16,64}$/;

const TIERS: readonly RewardTier[] = REWARD_TIERS;

const toPage = (page: unknown) => (Number.isInteger(page) && (page as number) >= 1 && (page as number) <= 10_000 ? (page as number) : 1);

const PARTNER_REF = /^[A-Za-z0-9_-]{1,64}$/;

function toClaimError(error: unknown): ClaimErrorCode {
  if (error instanceof LootPartnerUnavailableError) return "UNAVAILABLE";
  if (!isApiError(error)) return "SERVICE_ERROR";
  if (error.status === 409) return CONFLICTS[error.code ?? ""] ?? "UNAVAILABLE";
  if (error.status === 404) return "UNAVAILABLE";
  if (error.status === 401) return "SESSION_EXPIRED";
  return "SERVICE_ERROR";
}

export async function claimRewardAction(
  rewardId: string,
  idempotencyKey: string,
): Promise<ActionResult<ClaimOutcome, ClaimErrorCode>> {
  if (!rewardId) return fail("UNAVAILABLE");
  const key = IDEMPOTENCY_KEY.test(idempotencyKey) ? idempotencyKey : crypto.randomUUID();

  try {
    const outcome = await claimReward(rewardId, key);
    return outcome.wins.length > 0 ? { ok: true, data: outcome } : fail("SERVICE_ERROR");
  } catch (error) {
    return fail(toClaimError(error));
  }
}

export async function getCatalogueAction(
  filters: Pick<CatalogueFilters, "partnerId" | "tier" | "eligible" | "sort" | "search">,
  page = 1,
): Promise<ActionResult<Catalogue, "SESSION_EXPIRED" | "SERVICE_ERROR">> {
  try {
    return {
      ok: true,
      data: await getCatalogue(
        {
          partnerId: typeof filters.partnerId === "string" && PARTNER_REF.test(filters.partnerId) ? filters.partnerId : undefined,
          tier: filters.tier && TIERS.includes(filters.tier) ? filters.tier : undefined,
          eligible: filters.eligible === true ? true : undefined,
          sort: filters.sort && CATALOGUE_SORTS.includes(filters.sort) ? filters.sort : undefined,
          search: typeof filters.search === "string" ? filters.search.trim().slice(0, 100) || undefined : undefined,
        },
        toPage(page),
      ),
    };
  } catch (error) {
    if (isApiError(error) && error.isUnauthorized) {
      return { ok: false, error: { code: "SESSION_EXPIRED", message: MESSAGES.SESSION_EXPIRED } };
    }
    return { ok: false, error: { code: "SERVICE_ERROR", message: "We couldn't load the rewards." } };
  }
}

export async function getRewardAction(rewardId: string): Promise<ActionResult<Reward | null, "SERVICE_ERROR">> {
  try {
    return { ok: true, data: await getReward(rewardId) };
  } catch (error) {
    if (isApiError(error) && error.isNotFound) return { ok: true, data: null };
    return { ok: false, error: { code: "SERVICE_ERROR", message: "We couldn't refresh this reward." } };
  }
}

export async function getWinsAction(page = 1): Promise<ActionResult<WinsPage, "SESSION_EXPIRED" | "SERVICE_ERROR">> {
  try {
    return { ok: true, data: await getWins(toPage(page)) };
  } catch (error) {
    if (isApiError(error) && error.isUnauthorized) {
      return { ok: false, error: { code: "SESSION_EXPIRED", message: MESSAGES.SESSION_EXPIRED } };
    }
    return { ok: false, error: { code: "SERVICE_ERROR", message: "We couldn't load your wins." } };
  }
}

export async function claimLootAction(
  partnerId: PartnerId,
  idempotencyKey: string,
): Promise<ActionResult<LootClaimOutcome, ClaimErrorCode>> {
  if (!partnerId.trim()) return fail("UNAVAILABLE");
  const key = IDEMPOTENCY_KEY.test(idempotencyKey) ? idempotencyKey : crypto.randomUUID();

  try {
    const outcome = await claimLoot(partnerId, key);
    return outcome.loot.rewards.length > 0 ? { ok: true, data: outcome } : fail("SERVICE_ERROR");
  } catch (error) {
    return fail(toClaimError(error));
  }
}
