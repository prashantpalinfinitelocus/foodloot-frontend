import type { Metadata } from "next";

import { RewardForm } from "@/components/admin/reward-form";
import { unknownRewards } from "@/lib/admin/batch-check";
import { getBatch } from "@/services/admin/vouchers.service";
import { listPartners } from "@/services/admin/rewards.service";

export const metadata: Metadata = { title: "New reward" };

const one = (value: string | string[] | undefined): string => (Array.isArray(value) ? (value[0] ?? "") : (value ?? ""));

/** `?partner=&name=&batch=` comes from a voucher file that names a reward the partner doesn't have yet (Figma 08b). */
export default async function NewRewardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const partners = await listPartners();
  const name = one(raw.name).trim().slice(0, 300);
  const batchId = one(raw.batch);
  const partnerId = partners.some((p) => p.id === one(raw.partner)) ? one(raw.partner) : undefined;
  const batch = name && batchId ? await getBatch(batchId).catch(() => undefined) : undefined;
  const held = batch ? (unknownRewards(batch.errors).find((r) => r.name === name)?.rows ?? 0) : 0;
  return <RewardForm partners={partners} defaultPartnerId={partnerId} fromFile={batch ? { batchId: batch.id, name, held } : undefined} />;
}
