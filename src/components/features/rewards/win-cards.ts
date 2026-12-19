import type { LootClaim, Win } from "@/types/rewards";

export type WinCardItem = { kind: "win"; win: Win } | { kind: "loot"; loot: LootClaim };

/** The cards of My wins: the claimed Loot's coupons share one card, where the first of them would be. */
export function winCards(wins: readonly Win[], loot: LootClaim | null | undefined): WinCardItem[] {
  const lootIds = new Set(loot?.rewards.map((reward) => reward.id));
  let shown = false;
  return wins.flatMap((win): WinCardItem[] => {
    if (!loot || !lootIds.has(win.id)) return [{ kind: "win", win }];
    if (shown) return [];
    shown = true;
    return [{ kind: "loot", loot }];
  });
}

/** How many cards there are in all, from the backend's count of coupons (not every page of wins may be loaded). */
export function winCardCount(winsTotal: number, loot: LootClaim | null | undefined): number {
  return winsTotal - Math.max(0, (loot?.rewards.length ?? 0) - 1);
}
