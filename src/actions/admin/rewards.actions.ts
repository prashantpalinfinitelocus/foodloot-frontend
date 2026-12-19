"use server";

import { revalidatePath } from "next/cache";

import { ADMIN_ROUTES } from "@/constants/admin";
import { validateReward, type RewardFormValues } from "@/lib/admin/reward-validation";
import { ApiError } from "@/lib/api/errors";
import { createReward, deleteReward, listPartners, setPartnerLowStock, setRewardPaused, updateReward } from "@/services/admin/rewards.service";
import type { AdminReward } from "@/types/admin";

import { runAdminAction, type AdminActionResult } from "./result";

function invalid(errors: Record<string, string>): { ok: false; error: { code: string; message: string } } {
  return { ok: false, error: { code: "INVALID_INPUT", message: Object.values(errors)[0] ?? "Check the details." } };
}

export async function createRewardAction(values: RewardFormValues): Promise<AdminActionResult<AdminReward>> {
  const { input, errors } = validateReward(values);
  if (!input) return invalid(errors);
  const result = await runAdminAction(() => createReward(input));
  if (result.ok) revalidatePath(ADMIN_ROUTES.rewards);
  return result;
}

export async function updateRewardAction(id: string, values: RewardFormValues): Promise<AdminActionResult<AdminReward>> {
  const { input, errors } = validateReward(values);
  if (!input) return invalid(errors);
  const result = await runAdminAction(() => updateReward(id, input));
  if (result.ok) revalidatePath(ADMIN_ROUTES.rewards);
  return result;
}

export async function setRewardPausedAction(id: string, paused: boolean): Promise<AdminActionResult<AdminReward>> {
  const result = await runAdminAction(() => setRewardPaused(id, paused));
  if (result.ok) revalidatePath(ADMIN_ROUTES.rewards);
  return result;
}

export async function setPartnerLowStockAction(partnerId: string, showLowStock: boolean): Promise<AdminActionResult<{ partnerId: string; showLowStock: boolean }>> {
  return runAdminAction(async () => {
    const partner = (await listPartners()).find((p) => p.id === partnerId);
    if (!partner) throw new ApiError("Partner not found", 404, "");
    await setPartnerLowStock(partner, showLowStock);
    revalidatePath(ADMIN_ROUTES.rewards);
    return { partnerId, showLowStock };
  });
}

/** A 409 (code CONFLICT) carries the backend's reason; the dialog shows it and offers `force`. */
export async function deleteRewardAction(id: string, force = false): Promise<AdminActionResult<null>> {
  const result = await runAdminAction(async () => {
    await deleteReward(id, force);
    return null;
  });
  if (result.ok) {
    revalidatePath(ADMIN_ROUTES.rewards);
    revalidatePath(ADMIN_ROUTES.vouchers);
    revalidatePath(ADMIN_ROUTES.home);
  }
  return result;
}
