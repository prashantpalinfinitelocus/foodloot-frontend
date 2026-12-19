import type { Metadata } from "next";

import { AdminLinkButton } from "@/components/admin/button";
import { PlusIcon } from "@/components/admin/icons";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { RewardsTable } from "@/components/admin/rewards-table";
import { RewardsToolbar } from "@/components/admin/rewards-toolbar";
import { AdminTabs, type TabItem } from "@/components/admin/tabs";
import { ADMIN_ROUTES, tierLabel } from "@/constants/admin";
import { filterRewards, paginate, parseRewardListQuery, summaryLabel, tierCounts } from "@/lib/admin/reward-list";
import { getAdminOptions } from "@/services/admin/options.service";
import { listPartners, listRewards, listStock, toRewardRows } from "@/services/admin/rewards.service";

export const metadata: Metadata = { title: "Rewards" };

export default async function AdminRewardsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const query = parseRewardListQuery(raw);
  const [rewards, partners, stock, options] = await Promise.all([listRewards(), listPartners(), listStock(), getAdminOptions()]);
  const all = toRewardRows(rewards, partners, stock);
  const filtered = filterRewards(all, query);
  const counts = tierCounts(filtered);
  const inTab = query.tier ? filtered.filter((r) => r.tier === query.tier) : filtered;
  const { items, page, pages } = paginate(inTab, query.page);

  const hrefFor = (next: { tier?: string; page?: number }) => {
    const params = new URLSearchParams();
    const tier = "tier" in next ? next.tier : query.tier;
    if (tier) params.set("tier", tier);
    if (query.q) params.set("q", query.q);
    if (query.partnerId) params.set("partner", query.partnerId);
    if (query.region) params.set("region", query.region);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const qs = params.toString();
    return qs ? `${ADMIN_ROUTES.rewards}?${qs}` : ADMIN_ROUTES.rewards;
  };

  const tabs: TabItem[] = [
    { key: "all", label: "All", count: counts.all, href: hrefFor({ tier: undefined }) },
    ...options.tiers.filter(({ key }) => counts[key] > 0 || key === query.tier).map(({ key }) => ({ key, label: tierLabel(key), count: counts[key], href: hrefFor({ tier: key }) })),
  ];

  return (
    <>
      <PageHeader
        title="Rewards"
        subtitle="Everything users can claim with Points. Vouchers for each reward live in Vouchers."
        actions={
          <AdminLinkButton href={ADMIN_ROUTES.newReward} icon={<PlusIcon />} size="sm" className="h-[42px]">
            New reward
          </AdminLinkButton>
        }
      />
      <div className="flex flex-col gap-4">
        {/* One row on wide screens; below 1400px the filters go under the tabs. */}
        <div className="flex flex-col gap-3 min-[1400px]:flex-row min-[1400px]:items-center min-[1400px]:gap-2">
          <AdminTabs items={tabs} active={query.tier ?? "all"} ariaLabel="Reward tier" />
          <div className="min-w-0 min-[1400px]:flex-1">
            <RewardsToolbar partners={partners} regions={options.regions} summary={summaryLabel(inTab)} />
          </div>
        </div>
        <RewardsTable rows={items} partners={partners} regionLabel={Object.fromEntries(options.regions.map((r) => [r.value, r.label]))} />
        <Pagination page={page} pages={pages} shown={items.length} total={inTab.length} hrefFor={(p) => hrefFor({ page: p })} />
      </div>
    </>
  );
}
