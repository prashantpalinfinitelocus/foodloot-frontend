import { REWARD_TIERS, TIER_POINTS } from "@/constants/tiers";
import type { AnalyticsUserProperties } from "@/types/analytics";
import type { CampaignConfig } from "@/types/config";
import type { RewardTier } from "@/types/rewards";
import type { Transaction } from "@/types/wallet";

import { trackEvent } from "./gtag";

export interface ProgressState {
  balance: number;
  transactions: readonly Transaction[];
  config: CampaignConfig | null;
  loot: { threshold: number };
}

interface Ledger {
  /** Valid codes so far: every credit in the wallet is one bottle's code. */
  bottles: number;
  spent: number;
  /** The highest the balance has ever been, so a tier reached again after spending isn't a first time. */
  peak: number;
}

export function readLedger(transactions: readonly Transaction[]): Ledger {
  const ledger: Ledger = { bottles: 0, spent: 0, peak: 0 };
  let balance = 0;
  for (const item of [...transactions].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    const points = Math.abs(item.points);
    if (item.kind === "earned") {
      ledger.bottles += 1;
      balance += points;
      ledger.peak = Math.max(ledger.peak, balance);
    } else {
      ledger.spent += points;
      balance -= points;
    }
  }
  return ledger;
}

/** All the Points ever earned: what is in the wallet plus what was spent. */
export const lifetimePoints = (state: Pick<ProgressState, "balance" | "transactions">): number =>
  state.balance + readLedger(state.transactions).spent;

function tierThreshold(tier: RewardTier, { config, loot }: Pick<ProgressState, "config" | "loot">): number {
  return config?.tierPoints[tier] ?? (tier === "loot" && loot.threshold > 0 ? loot.threshold : TIER_POINTS[tier]);
}

/** The highest tier the balance reaches, or undefined below the first one. */
export const currentTier = (state: ProgressState): RewardTier | undefined =>
  [...REWARD_TIERS].reverse().find((tier) => state.balance >= tierThreshold(tier, state));

/** The sheet's bands; "above 50,000" is its "Close to bumper" audience. */
export function pointsBand(balance: number): AnalyticsUserProperties["points_band"] {
  if (balance < 10_000) return "below_10k";
  return balance <= 50_000 ? "10k_to_50k" : "above_50k";
}

/** A valid code was added: the Points, the progress they make and the tiers they unlock. `before` is the state without it. */
export function trackPointsCredited(before: ProgressState, added: number, balance: number): void {
  const ledger = readLedger(before.transactions);
  const bottles = ledger.bottles + 1;
  trackEvent("points_credited", { points_added: added, points_balance: balance, code_number: bottles });
  trackEvent("bumper_progress", {
    bottles_count: bottles,
    points_balance: balance,
    points_spent: ledger.spent,
    lifetime_points: balance + ledger.spent,
  });

  const peak = Math.max(ledger.peak, before.balance);
  for (const tier of REWARD_TIERS) {
    const threshold = tierThreshold(tier, before);
    if (peak >= threshold || balance < threshold) continue;
    trackEvent("tier_unlocked", { tier, points_balance: balance });
    // The sheet's Bumper: the Loot reached with no Points spent on other rewards.
    if (tier === "loot" && ledger.spent === 0) {
      trackEvent("bumper_unlocked", { bottles_count: bottles, points_balance: balance });
    }
  }
}

/** Points were spent on a claim. `before` is the state without it. */
export function trackPointsSpent(before: ProgressState, balance: number): void {
  const lifetime = lifetimePoints(before);
  trackEvent("bumper_progress", {
    bottles_count: readLedger(before.transactions).bottles,
    points_balance: balance,
    points_spent: lifetime - balance,
    lifetime_points: lifetime,
  });
}
