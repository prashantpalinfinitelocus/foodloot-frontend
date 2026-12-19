import type { Metadata } from "next";

import { AddVouchers } from "@/components/admin/add-vouchers";
import { isApiError } from "@/lib/api/errors";
import { listVoucherFeeds } from "@/services/admin/feeds.service";
import { listPartners, listRewards } from "@/services/admin/rewards.service";

export const metadata: Metadata = { title: "Add vouchers" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AddVouchersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const [rewards, partners, feeds] = await Promise.all([
    listRewards(),
    listPartners(),
    listVoucherFeeds().catch((error: unknown) => {
      if (isApiError(error) && error.isNotFound) return [];
      throw error;
    }),
  ]);
  return (
    <AddVouchers rewards={rewards} partners={partners} feeds={feeds} defaultRewardId={first(params.reward)} initialMode={first(params.mode) === "api" ? "api" : "file"} />
  );
}
