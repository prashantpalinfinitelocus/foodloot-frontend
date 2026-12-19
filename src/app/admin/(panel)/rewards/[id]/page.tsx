import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RewardForm } from "@/components/admin/reward-form";
import { isApiError } from "@/lib/api/errors";
import { getLastEdit } from "@/services/admin/dashboard.service";
import { getReward, listPartners } from "@/services/admin/rewards.service";
import { listVouchers } from "@/services/admin/vouchers.service";

export const metadata: Metadata = { title: "Edit reward" };

export default async function EditRewardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [reward, partners, lastEdit] = await Promise.all([
    getReward(id).catch((error: unknown) => {
      if (isApiError(error) && (error.isNotFound || error.status === 400)) notFound();
      throw error;
    }),
    listPartners(),
    getLastEdit("reward", id),
  ]);
  const held = reward.detailsComplete ? undefined : (await listVouchers({ rewardId: id, status: "staged", pageSize: 1 }).catch(() => undefined))?.total;
  return <RewardForm partners={partners} reward={reward} lastEdit={lastEdit} heldVouchers={held} />;
}
