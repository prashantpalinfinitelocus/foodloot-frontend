"use server";

import { revalidatePath } from "next/cache";

import { ADMIN_ROUTES, ACCEPTED_VOUCHER_FILE, MAX_UPLOAD_BYTES } from "@/constants/admin";
import {
  cancelBatch,
  deleteBatch,
  fetchBatchErrorsCsv,
  lookupVoucher,
  publishBatch,
  removeVouchers,
  undoRemoval,
  uploadBatch,
  type RemovalScope,
} from "@/services/admin/vouchers.service";
import { createVoucherFeed, deleteVoucherFeed, syncVoucherFeed } from "@/services/admin/feeds.service";
import type { AdminBatch, AdminRemoval, VoucherFeed, VoucherLookup } from "@/types/admin";

import { runAdminAction, type AdminActionResult } from "./result";


const fail = (code: string, message: string): { ok: false; error: { code: string; message: string } } => ({
  ok: false,
  error: { code, message },
});

/** A file is uploaded for one reward (`rewardId`) or for a partner whose file names the reward per row (`partnerId`). */
export async function uploadBatchAction(formData: FormData): Promise<AdminActionResult<AdminBatch>> {
  const rewardId = String(formData.get("rewardId") ?? "");
  const partnerId = String(formData.get("partnerId") ?? "");
  const file = formData.get("file");
  const layoutRaw = String(formData.get("layout") ?? "").trim();
  if (!rewardId && !partnerId) return fail("INVALID_INPUT", "Choose the reward these vouchers belong to.");
  if (!(file instanceof File) || file.size === 0) return fail("INVALID_INPUT", "Choose a voucher file.");
  if (!ACCEPTED_VOUCHER_FILE.test(file.name)) return fail("INVALID_FILE", "Use a CSV, Excel or JSON file.");
  if (file.size > MAX_UPLOAD_BYTES) return fail("INVALID_FILE", "That file is over 20 MB.");
  let layout: Record<string, string> | undefined;
  if (layoutRaw) {
    try {
      const parsed: unknown = JSON.parse(layoutRaw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("layout");
      layout = Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, String(v)]));
    } catch {
      return fail("INVALID_INPUT", "The column layout isn't valid.");
    }
  }
  const result = await runAdminAction(() => uploadBatch(rewardId ? { rewardId, layout } : { partnerId, layout }, file));
  if (result.ok) revalidatePath(ADMIN_ROUTES.vouchers);
  return result;
}

export async function publishBatchAction(id: string): Promise<AdminActionResult<AdminBatch>> {
  const result = await runAdminAction(() => publishBatch(id));
  if (result.ok) {
    revalidatePath(ADMIN_ROUTES.vouchers);
    revalidatePath(ADMIN_ROUTES.rewards);
    revalidatePath(ADMIN_ROUTES.home);
  }
  return result;
}

export async function cancelBatchAction(id: string): Promise<AdminActionResult<AdminBatch>> {
  const result = await runAdminAction(() => cancelBatch(id));
  if (result.ok) revalidatePath(ADMIN_ROUTES.vouchers);
  return result;
}

export async function deleteBatchAction(id: string): Promise<AdminActionResult<null>> {
  const result = await runAdminAction(async () => {
    await deleteBatch(id);
    return null;
  });
  if (result.ok) revalidatePath(ADMIN_ROUTES.vouchers);
  return result;
}

export async function removeVouchersAction(scope: RemovalScope, ref: string): Promise<AdminActionResult<AdminRemoval>> {
  if (!ref.trim()) return fail("INVALID_INPUT", "Nothing selected to remove.");
  const result = await runAdminAction(() => removeVouchers(scope, ref.trim()));
  if (result.ok) {
    revalidatePath(ADMIN_ROUTES.vouchers);
    revalidatePath(ADMIN_ROUTES.rewards);
  }
  return result;
}

export async function undoRemovalAction(id: string): Promise<AdminActionResult<AdminRemoval>> {
  const result = await runAdminAction(() => undoRemoval(id));
  if (result.ok) revalidatePath(ADMIN_ROUTES.vouchers);
  return result;
}

export async function lookupVoucherAction(code: string): Promise<AdminActionResult<VoucherLookup[]>> {
  const clean = code.trim();
  if (!clean) return fail("INVALID_INPUT", "Paste a voucher code.");
  return runAdminAction(() => lookupVoucher(clean));
}

export async function batchErrorsCsvAction(id: string): Promise<AdminActionResult<{ filename: string; body: string }>> {
  return runAdminAction(() => fetchBatchErrorsCsv(id));
}

export async function createVoucherFeedAction(input: {
  partnerId: string;
  rewardId?: string;
  name?: string;
  url: string;
  accessKey: string;
}): Promise<AdminActionResult<VoucherFeed>> {
  let parsed: URL | undefined;
  try {
    parsed = new URL(input.url.trim());
  } catch {
    parsed = undefined;
  }
  if (!input.partnerId) return fail("INVALID_INPUT", "Choose the partner this feed belongs to.");
  if (!parsed || parsed.protocol !== "https:") return fail("INVALID_INPUT", "Enter the feed URL, starting with https://.");
  if (!input.accessKey.trim()) return fail("INVALID_INPUT", "Enter the access key.");
  const result = await runAdminAction(() =>
    createVoucherFeed({ partnerId: input.partnerId, rewardId: input.rewardId, name: input.name?.trim(), url: parsed.toString(), accessKey: input.accessKey.trim() }),
  );
  if (result.ok) {
    revalidatePath(ADMIN_ROUTES.vouchers);
    revalidatePath(ADMIN_ROUTES.addVouchers);
  }
  return result;
}

export async function syncVoucherFeedAction(id: string): Promise<AdminActionResult<VoucherFeed>> {
  const result = await runAdminAction(() => syncVoucherFeed(id));
  if (result.ok) {
    revalidatePath(ADMIN_ROUTES.addVouchers);
    revalidatePath(ADMIN_ROUTES.home);
  }
  return result;
}

export async function deleteVoucherFeedAction(id: string): Promise<AdminActionResult<null>> {
  const result = await runAdminAction(async () => {
    await deleteVoucherFeed(id);
    return null;
  });
  if (result.ok) revalidatePath(ADMIN_ROUTES.addVouchers);
  return result;
}
