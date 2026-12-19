import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CheckBatch } from "@/components/admin/check-batch";
import { isApiError } from "@/lib/api/errors";
import { listPartners, listRewards } from "@/services/admin/rewards.service";
import { getBatch } from "@/services/admin/vouchers.service";

export const metadata: Metadata = { title: "Check vouchers" };

export default async function CheckBatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const batch = await getBatch(id).catch((error: unknown) => {
    if (isApiError(error) && (error.isNotFound || error.status === 400)) notFound();
    throw error;
  });
  const [rewards, partners] = await Promise.all([listRewards(), listPartners()]);
  return <CheckBatch batch={batch} rewards={rewards} partners={partners} now={new Date().toISOString()} />;
}
