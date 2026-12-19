"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { updateProfileAction } from "@/actions/profile.actions";
import { claimLootAction, claimRewardAction, getRewardAction, getWinsAction } from "@/actions/rewards.actions";
import { getWalletAction } from "@/actions/wallet.actions";
import { trackPointsCredited, trackPointsSpent } from "@/lib/analytics/progress";
import { hasAnsweredAlertsPrompt, rememberAlertsPrompt, subscribeAlertsPrompt } from "@/lib/utils/alerts-prompt";
import { formatNumber } from "@/lib/utils/format";
import { createIdempotencyKey } from "@/lib/utils/idempotency";
import { settleWithin } from "@/lib/utils/settle";
import { useSessionExpired } from "@/hooks/use-session-expired";
import type { ProfileErrors } from "@/lib/utils/validation";
import type { ProfileChanges, ProfileInput, UserProfile } from "@/types/auth";
import type { Campaign } from "@/types/campaign";
import type { CampaignConfig } from "@/types/config";
import type { FaqGroup } from "@/types/content";
import { createPartnerResolver } from "@/lib/utils/partner-resolver";
import type { Partner } from "@/types/partners";
import type {
  Catalogue,
  CatalogueCounts,
  ClaimErrorCode,
  LootClaim,
  LootStatus,
  PartnerId,
  Reward,
  Win,
} from "@/types/rewards";
import type { Transaction } from "@/types/wallet";
import type { FeaturedBrand } from "@/constants/campaign";

/** How long a claim may stay on CLAIMING before the page stops waiting for its answer (QA B5-03). */
export const CLAIM_TIMEOUT_MS = 30_000;

/**
 * A claim whose answer was lost or never came: it may have gone through, so the user is sent to My wins rather
 * than told it failed. The claim keeps its Idempotency-Key, so trying again can't issue a second voucher.
 */
export const CLAIM_UNCONFIRMED = "We couldn't confirm your claim. Check My wins before you try again.";

const unconfirmed = { ok: false as const, error: { code: "SERVICE_ERROR" as const, message: CLAIM_UNCONFIRMED } };

/** How long Save changes may stay on SAVING before the page stops waiting for the answer. */
export const PROFILE_TIMEOUT_MS = 20_000;

/** A save that never got an answer: usually text the firewall blocks (HTML or script-like), or a lost connection. */
export const PROFILE_NOT_SAVED_MESSAGE = "We couldn't save your profile. Remove any special characters and try again.";

const PROFILE_NOT_SAVED = { ok: false as const, error: { code: "SERVICE_ERROR" as const, message: PROFILE_NOT_SAVED_MESSAGE } };

export interface AppData {
  user: UserProfile;
  balance: number;
  transactions: Transaction[];
  rewards: Reward[];
  catalogue: Catalogue;
  catalogueCounts: CatalogueCounts | null;
  wins: Win[];
  winsPage: number;
  winsTotal: number;
  winsHasMore: boolean;
  lootClaim: LootClaim | null;
  loot: LootStatus;
  homePartners: FeaturedBrand[];
  campaign: Campaign;
  /** Tier unlock levels and region from the backend `/config`; null when it could not be loaded. */
  config: CampaignConfig | null;
  partners: Partner[];
  faqs: FaqGroup[];
}

export type ClaimResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ClaimErrorCode; message: string };

interface AppDataState extends AppData {
  lootUnlocked: boolean;
  pointsToLoot: number;
  partnerById: (id: PartnerId) => Partner;
  addPoints: (points: number, newBalance?: number) => void;
  /** A code just added Points and Home has not poured them into the glass yet. */
  pourPending: boolean;
  clearPour: () => void;
  claimReward: (rewardId: string) => Promise<ClaimResult<Win>>;
  refreshReward: (rewardId: string) => Promise<void>;
  mergeRewards: (rewards: Reward[]) => void;
  /** Loads the next page of wins; false when it couldn't (nothing more, or the request failed). */
  loadMoreWins: () => Promise<boolean>;
  winsLoading: boolean;
  claimLoot: (partnerId: PartnerId) => Promise<ClaimResult<LootClaim>>;
  updateProfile: (
    input: ProfileInput,
  ) => Promise<{ ok: true } | { ok: false; message: string; fieldErrors?: ProfileErrors }>;
  alertsPrompted: boolean;
  setAlertsPrompted: () => void;
}

const AppDataContext = createContext<AppDataState | null>(null);

function upsertById<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const byId = new Map(incoming.map((item) => [item.id, item]));
  const updated = current.map((item) => byId.get(item.id) ?? item);
  const known = new Set(current.map((item) => item.id));
  return [...updated, ...incoming.filter((item) => !known.has(item.id))];
}

export function AppDataProvider({ initial, children }: { initial: AppData; children: ReactNode }) {
  const [data, setData] = useState<AppData>(initial);
  const onSessionExpired = useSessionExpired();
  // The data as it stands, for the analytics of a change: read when the change lands, without remaking the callbacks.
  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  }, [data]);
  const mobile = data.user.mobile;
  // The prompt shows once per user: an earlier answer (accepted or "Not now") is remembered in this browser.
  const answeredBefore = useSyncExternalStore(
    subscribeAlertsPrompt,
    () => hasAnsweredAlertsPrompt(mobile),
    () => false,
  );
  const [answeredNow, setAnsweredNow] = useState(false);
  const alertsPrompted = answeredBefore || answeredNow;
  const setAlertsPrompted = useCallback(() => {
    rememberAlertsPrompt(mobile);
    setAnsweredNow(true);
  }, [mobile]);

  const refreshWallet = useCallback(async () => {
    const result = await getWalletAction();
    if (!result.ok) return;
    const { balance, transactions } = result.data;
    setData((current) => ({ ...current, balance, transactions }));
  }, []);

  const [pourPending, setPourPending] = useState(false);
  const clearPour = useCallback(() => setPourPending(false), []);

  const addPoints = useCallback(
    (points: number, newBalance?: number) => {
      setPourPending(true);
      trackPointsCredited(latest.current, points, newBalance ?? latest.current.balance + points);
      setData((current) => ({ ...current, balance: newBalance ?? current.balance + points }));
      void refreshWallet();
    },
    [refreshWallet],
  );

  const claimKeys = useRef(new Map<string, string>());

  /** After a lost claim answer: reload the balance and the newest wins, so a claim that did go through shows up. */
  const syncAfterUnconfirmedClaim = useCallback(async () => {
    void refreshWallet();
    const result = await settleWithin(() => getWinsAction(1), CLAIM_TIMEOUT_MS, null);
    if (!result?.ok) return;
    const page = result.data;
    setData((current) => {
      // The newest wins go on top, as a claim's own win does.
      const byId = new Map(page.wins.map((win) => [win.id, win]));
      const known = new Set(current.wins.map((win) => win.id));
      const fresh = page.wins.filter((win) => !known.has(win.id));
      return { ...current, wins: [...fresh, ...current.wins.map((win) => byId.get(win.id) ?? win)], winsTotal: page.total };
    });
  }, [refreshWallet]);

  const claimReward = useCallback(
    async (rewardId: string): Promise<ClaimResult<Win>> => {
      const reward = data.rewards.find((item) => item.id === rewardId);
      if (!reward) return { ok: false, code: "SERVICE_ERROR", message: "Reward not found." };
      if (reward.points > data.balance) {
        return {
          ok: false,
          code: "NOT_ENOUGH_POINTS",
          message: `You need ${formatNumber(reward.points - data.balance)} more Points.`,
        };
      }

      const key = claimKeys.current.get(rewardId) ?? createIdempotencyKey();
      claimKeys.current.set(rewardId, key);

      const result = await settleWithin(() => claimRewardAction(rewardId, key), CLAIM_TIMEOUT_MS, unconfirmed);
      if (!result.ok) {
        if (result === unconfirmed) void syncAfterUnconfirmedClaim();
        onSessionExpired(result.error.code);
        if (result.error.code !== "SERVICE_ERROR") claimKeys.current.delete(rewardId);
        if (result.error.code === "SOLD_OUT") {
          setData((current) => ({
            ...current,
            rewards: current.rewards.map((item) =>
              item.id === rewardId ? { ...item, stock: "soldOut" } : item,
            ),
          }));
        }
        return { ok: false, code: result.error.code, message: result.error.message };
      }

      claimKeys.current.delete(rewardId);
      const { wins, balance } = result.data;
      const [first] = wins;
      if (!first) return { ok: false, code: "SERVICE_ERROR", message: "We couldn't claim this reward. Please try again." };
      trackPointsSpent(latest.current, balance);

      setData((current) => ({
        ...current,
        balance,
        wins: [...wins, ...current.wins],
        winsTotal: current.winsTotal + wins.length,
      }));
      void refreshWallet();
      return { ok: true, data: first };
    },
    [data.balance, data.rewards, refreshWallet, onSessionExpired, syncAfterUnconfirmedClaim],
  );

  const refreshReward = useCallback(async (rewardId: string) => {
    const result = await getRewardAction(rewardId);
    if (!result.ok) return;
    const fresh = result.data;
    setData((current) => ({
      ...current,
      rewards: fresh ? upsertById(current.rewards, [fresh]) : current.rewards.filter((item) => item.id !== rewardId),
    }));
  }, []);

  const mergeRewards = useCallback((rewards: Reward[]) => {
    if (rewards.length === 0) return;
    setData((current) => ({ ...current, rewards: upsertById(current.rewards, rewards) }));
  }, []);

  const [winsLoading, setWinsLoading] = useState(false);
  const winsRequest = useRef(false);
  const loadMoreWins = useCallback(async () => {
    if (winsRequest.current || !data.winsHasMore) return false;
    winsRequest.current = true;
    setWinsLoading(true);
    const result = await getWinsAction(data.winsPage + 1);
    winsRequest.current = false;
    setWinsLoading(false);
    if (!result.ok) {
      onSessionExpired(result.error.code);
      return false;
    }
    const page = result.data;
    setData((current) => ({
      ...current,
      wins: upsertById(current.wins, page.wins),
      winsPage: page.page,
      winsTotal: page.total,
      winsHasMore: page.hasMore,
    }));
    return true;
  }, [data.winsHasMore, data.winsPage, onSessionExpired]);

  const lootUnlocked = data.loot.unlocked || data.balance >= data.loot.threshold;

  const claimLoot = useCallback(
    async (partnerId: PartnerId): Promise<ClaimResult<LootClaim>> => {
      if (data.lootClaim || data.loot.alreadyClaimed) {
        return { ok: false, code: "ALREADY_CLAIMED", message: "You've already claimed your Loot." };
      }
      if (!lootUnlocked) {
        return { ok: false, code: "NOT_ENOUGH_POINTS", message: "Your Loot isn't unlocked yet." };
      }
      const keyId = `loot-${partnerId}`;
      const key = claimKeys.current.get(keyId) ?? createIdempotencyKey();
      claimKeys.current.set(keyId, key);

      const result = await settleWithin(() => claimLootAction(partnerId, key), CLAIM_TIMEOUT_MS, unconfirmed);
      if (!result.ok) {
        if (result === unconfirmed) void syncAfterUnconfirmedClaim();
        onSessionExpired(result.error.code);
        if (result.error.code !== "SERVICE_ERROR") claimKeys.current.delete(keyId);
        return { ok: false, code: result.error.code, message: result.error.message };
      }

      claimKeys.current.delete(keyId);
      const { balance } = result.data;
      // The total is the Loot's value, as every screen before this one says.
      const loot = { ...result.data.loot, total: data.loot.valueInr || result.data.loot.total };
      trackPointsSpent(latest.current, balance);
      setData((current) => ({
        ...current,
        balance,
        lootClaim: loot,
        loot: { ...current.loot, alreadyClaimed: true },
        wins: [...loot.rewards, ...current.wins],
        winsTotal: current.winsTotal + loot.rewards.length,
      }));
      void refreshWallet();
      return { ok: true, data: loot };
    },
    [data.lootClaim, data.loot.alreadyClaimed, data.loot.valueInr, lootUnlocked, refreshWallet, onSessionExpired, syncAfterUnconfirmedClaim],
  );

  const updateProfile = useCallback(
    async (input: ProfileInput) => {
      const before = data.user;
      const same = (a?: string, b?: string) => (a ?? "").trim() === (b ?? "").trim();
      const changes: ProfileChanges = {
        details: !same(input.name, before.name) || !same(input.email, before.email),
        address:
          !same(input.address, before.address) ||
          !same(input.city, before.city) ||
          !same(input.pinCode, before.pinCode),
      };

      const result = await settleWithin(
        () => updateProfileAction({ ...input, state: before.state }, changes),
        PROFILE_TIMEOUT_MS,
        PROFILE_NOT_SAVED,
      );
      if (!result.ok) {
        onSessionExpired(result.error.code);
        return { ok: false as const, message: result.error.message, fieldErrors: result.fieldErrors };
      }
      const saved = result.data;
      setData((current) => ({ ...current, user: saved ?? { ...current.user, ...input } }));
      return { ok: true as const };
    },
    [data.user, onSessionExpired],
  );

  const partnerById = useMemo(() => createPartnerResolver(data.partners, [...data.wins, ...data.rewards, ...data.loot.options]), [data.partners, data.rewards, data.wins, data.loot.options]);

  const value = useMemo<AppDataState>(
    () => ({
      ...data,
      partnerById,
      lootUnlocked,
      pointsToLoot: Math.max(0, data.loot.threshold - data.balance),
      addPoints,
      pourPending,
      clearPour,
      claimReward,
      refreshReward,
      mergeRewards,
      loadMoreWins,
      winsLoading,
      claimLoot,
      updateProfile,
      alertsPrompted,
      setAlertsPrompted,
    }),
    [
      data,
      partnerById,
      lootUnlocked,
      addPoints,
      pourPending,
      clearPour,
      claimReward,
      refreshReward,
      mergeRewards,
      loadMoreWins,
      winsLoading,
      claimLoot,
      updateProfile,
      alertsPrompted,
      setAlertsPrompted,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataState {
  const state = useContext(AppDataContext);
  if (!state) throw new Error("useAppData must be used inside <AppDataProvider>.");
  return state;
}
