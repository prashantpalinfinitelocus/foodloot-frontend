import { ADMIN_PAGE_SIZE, TIERS, type Region, type Tier } from "@/constants/admin";
import type { RewardRow } from "@/types/admin";

export interface RewardListQuery {
  tier?: Tier;
  region?: Region;
  partnerId?: string;
  q?: string;
  page: number;
}

const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

export function parseRewardListQuery(params: Record<string, string | string[] | undefined>): RewardListQuery {
  const tier = first(params.tier);
  const region = first(params.region);
  const page = Number.parseInt(first(params.page), 10);
  return {
    tier: (TIERS as readonly string[]).includes(tier) ? (tier as Tier) : undefined,
    region: region === "all" || region === "south_west" || region === "north_east" ? region : undefined,
    partnerId: first(params.partner) || undefined,
    q: first(params.q).trim() || undefined,
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Everything except the tier tab, so tab counts stay stable while searching and filtering. */
export function filterRewards(rows: RewardRow[], query: Omit<RewardListQuery, "page" | "tier">): RewardRow[] {
  const needle = query.q?.toLowerCase();
  return rows.filter((row) => {
    if (query.partnerId && row.partnerId !== query.partnerId) return false;
    if (query.region && !row.regions.includes(query.region) && !row.regions.includes("all")) return false;
    if (needle && !`${row.offerText} ${row.name} ${row.partnerName}`.toLowerCase().includes(needle)) return false;
    return true;
  });
}

export function tierCounts(rows: RewardRow[]): Record<Tier | "all", number> {
  const counts: Record<Tier | "all", number> = { all: rows.length, treat: 0, bite: 0, feast: 0, loot: 0 };
  for (const row of rows) counts[row.tier] += 1;
  return counts;
}

export function paginate<T>(items: T[], page: number, size = ADMIN_PAGE_SIZE): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, pages);
  return { items: items.slice((current - 1) * size, current * size), page: current, pages };
}

export function limitLabel(row: Pick<RewardRow, "tier" | "dailyLimit" | "monthlyLimit">): string {
  if (row.tier === "loot") return "1 per user";
  const parts = [row.dailyLimit ? `${row.dailyLimit} a day` : "", row.monthlyLimit ? `${row.monthlyLimit} a month` : ""].filter(Boolean);
  return parts.length ? parts.join(", ") : "No limit";
}

export function summaryLabel(rows: RewardRow[]): string {
  const sold = rows.filter((r) => r.displayStatus === "sold_out").length;
  const paused = rows.filter((r) => r.displayStatus === "paused").length;
  const ended = rows.filter((r) => r.displayStatus === "ended").length;
  return [`${rows.length} rewards`, sold ? `${sold} sold out` : "", paused ? `${paused} paused` : "", ended ? `${ended} ended` : ""].filter(Boolean).join(" · ");
}
