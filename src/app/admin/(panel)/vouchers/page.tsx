import type { Metadata } from "next";

import { VouchersView } from "@/components/admin/vouchers-view";
import { REGIONS, type Region } from "@/constants/admin";
import { buildPartnerCards, buildUploadRows } from "@/lib/admin/vouchers-overview";
import { getAdminOptions } from "@/services/admin/options.service";
import { listPartners, listRewards, listStock } from "@/services/admin/rewards.service";
import { listBatches, listVouchers } from "@/services/admin/vouchers.service";

export const metadata: Metadata = { title: "Vouchers" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const CODE_STEPS = [5, 25, 50];

export default async function AdminVouchersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const regionParam = first(params.region);
  const region = (REGIONS as readonly string[]).includes(regionParam ?? "") ? (regionParam as Region) : undefined;
  const codeCount = Number(first(params.codes));
  const codePageSize = CODE_STEPS.includes(codeCount) ? codeCount : 5;
  const [rewards, partners, stock, options, batches, codes] = await Promise.all([
    listRewards(),
    listPartners(),
    listStock(),
    getAdminOptions(),
    listBatches({ pageSize: 50 }),
    listVouchers({ pageSize: codePageSize }),
  ]);
  const publishedId = first(params.reward);
  const published = Number(first(params.published)) || undefined;

  // Per upload: how many of its vouchers are still available and when they expire (one small call each); per brand: how many were claimed.
  const [availabilityList, issuedList] = await Promise.all([
    Promise.all(
      batches.items.map(async (batch) => {
        if (batch.status !== "published") return [batch.id, { available: 0 }] as const;
        const page = await listVouchers({ batchId: batch.id, status: "available", pageSize: 1 }).catch(() => undefined);
        return [batch.id, { available: page?.total ?? 0, expiresAt: page?.items[0]?.expiresAt }] as const;
      }),
    ),
    Promise.all(partners.map(async (partner) => [partner.id, (await listVouchers({ partnerId: partner.id, status: "issued", pageSize: 1 }).catch(() => undefined))?.total ?? 0] as const)),
  ]);
  const regionLabels = Object.fromEntries(options.regions.map((r) => [r.value, r.label]));

  return (
    <VouchersView
      region={region}
      regionOptions={options.regions}
      cards={buildPartnerCards({ partners, rewards, stock, issuedByPartner: Object.fromEntries(issuedList), region })}
      uploads={buildUploadRows({ batches: batches.items, partners, rewards, availability: Object.fromEntries(availabilityList), regionLabels, region })}
      codes={codes.items}
      codeTotal={codes.total}
      codeStep={codePageSize}
      batchNames={Object.fromEntries(batches.items.map((b) => [b.id, b.fileName]))}
      rewards={rewards}
      partners={partners}
      stock={stock}
      justPublished={published && publishedId ? { count: published, reward: rewards.find((r) => r.id === publishedId) } : undefined}
    />
  );
}
