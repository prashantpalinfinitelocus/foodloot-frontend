"use server";

import { revalidatePath } from "next/cache";

import { ADMIN_ROUTES } from "@/constants/admin";
import { validatePartner } from "@/lib/admin/partner-validation";
import { createPartner, deletePartner, updatePartner } from "@/services/admin/partners.service";
import type { AdminPartner, PartnerInput } from "@/types/admin";

import { runAdminAction, type AdminActionResult } from "./result";

const refresh = () => {
  revalidatePath(ADMIN_ROUTES.rewards);
  revalidatePath(ADMIN_ROUTES.newReward);
};

export async function savePartnerAction(id: string | undefined, values: PartnerInput): Promise<AdminActionResult<AdminPartner>> {
  const { input, errors } = validatePartner(values);
  if (!input) return { ok: false, error: { code: "INVALID_INPUT", message: Object.values(errors)[0] ?? "Check the details." } };
  const result = await runAdminAction(() => (id ? updatePartner(id, input) : createPartner(input)));
  if (result.ok) refresh();
  return result;
}

export async function deletePartnerAction(id: string): Promise<AdminActionResult<null>> {
  const result = await runAdminAction(async () => {
    await deletePartner(id);
    return null;
  });
  if (result.ok) refresh();
  return result;
}
