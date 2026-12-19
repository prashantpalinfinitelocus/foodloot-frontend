import type { Metadata } from "next";

import { PageHeader } from "@/components/admin/page-header";
import { VoucherLookupForm } from "@/components/admin/voucher-lookup";
import { ADMIN_ROUTES } from "@/constants/admin";
import { listPartners, listRewards } from "@/services/admin/rewards.service";

export const metadata: Metadata = { title: "Look up a voucher" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function VoucherLookupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const [partners, rewards] = await Promise.all([listPartners(), listRewards()]);
  return (
    <>
      <PageHeader
        title="Look up a voucher"
        subtitle="Paste any voucher code to see where it is and who has it."
        breadcrumb={[{ label: "Vouchers", href: ADMIN_ROUTES.vouchers }, { label: "Look up a voucher" }]}
      />
      <VoucherLookupForm partners={partners} rewards={rewards} initialCode={first(params.code) ?? ""} />
    </>
  );
}
