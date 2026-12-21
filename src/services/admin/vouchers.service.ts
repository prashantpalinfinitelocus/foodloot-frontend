import "server-only";

import { serverEnv } from "@/config/env.server";
import { ADMIN_API } from "@/constants/admin";
import { adminApi } from "@/lib/admin/api";
import { readAdminToken } from "@/lib/admin/session";
import { unwrapEnvelope } from "@/lib/api/envelope";
import { ApiError } from "@/lib/api/errors";
import { toApiError } from "@/lib/api/http-client";
import type { AdminBatch, AdminRemoval, AdminVoucher, Paged, VoucherLookup } from "@/types/admin";

import {
  toBatch,
  toLookup,
  toPaged,
  toRemoval,
  toVoucher,
  type BatchDto,
  type CouponDto,
  type LookupDto,
  type PageDto,
} from "./mappers";

export async function listBatches(query: { rewardId?: string; page?: number; pageSize?: number } = {}): Promise<Paged<AdminBatch>> {
  const dto = await adminApi.get<PageDto<BatchDto>>(ADMIN_API.batches, {
    query: { reward_id: query.rewardId, page: query.page, page_size: query.pageSize },
  });
  return toPaged(dto, toBatch);
}

export async function getBatch(id: string): Promise<AdminBatch> {
  return toBatch(await adminApi.get<BatchDto>(ADMIN_API.batch(id)));
}

/**
 * Uploads a CSV, Excel or JSON voucher file. The backend checks every row and stages the good ones.
 * Uses fetch directly: it sets the multipart boundary itself, which the JSON client does not.
 */
export interface UploadTarget {
  /** One reward for the whole file. */
  rewardId?: string;
  /** Alone when the file names the reward in a `reward` column. */
  partnerId?: string;
  /** Column names in the partner's file, e.g. {"code":"Voucher No","expiry":"Valid Till"}. */
  layout?: Record<string, string>;
}

export async function uploadBatch(target: UploadTarget, file: File): Promise<AdminBatch> {
  const form = new FormData();
  if (target.rewardId) form.set("reward_id", target.rewardId);
  else if (target.partnerId) form.set("partner_id", target.partnerId);
  if (target.layout && Object.keys(target.layout).length) form.set("layout", JSON.stringify(target.layout));
  form.set("file", file, file.name);
  const token = await readAdminToken();
  const url = `${serverEnv.apiBaseUrl.replace(/\/+$/, "")}${ADMIN_API.batches}`;
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", body: form, headers: { Authorization: token ? `Bearer ${token}` : "" }, cache: "no-store" });
  } catch (error) {
    throw toApiError(error);
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw new ApiError(`Request failed with status ${response.status}`, response.status, url, body, "HTTP");
  return toBatch(unwrapEnvelope(body, { config: { url } } as never) as BatchDto);
}

export async function publishBatch(id: string): Promise<AdminBatch> {
  return toBatch(await adminApi.post<BatchDto>(ADMIN_API.batchPublish(id)));
}

export async function cancelBatch(id: string): Promise<AdminBatch> {
  return toBatch(await adminApi.post<BatchDto>(ADMIN_API.batchCancel(id)));
}

/** DELETE /admin/coupon-batches/:id: only an unpublished batch can go; the backend answers 409 with a message otherwise. */
export async function deleteBatch(id: string): Promise<void> {
  await adminApi.post(ADMIN_API.batchDelete(id));
}

export async function listVouchers(query: {
  rewardId?: string;
  partnerId?: string;
  batchId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<Paged<AdminVoucher>> {
  const dto = await adminApi.get<PageDto<CouponDto>>(ADMIN_API.coupons, {
    query: { reward_id: query.rewardId, partner_id: query.partnerId, batch_id: query.batchId, status: query.status, page: query.page, page_size: query.pageSize },
  });
  return toPaged(dto, toVoucher);
}

export async function lookupVoucher(code: string): Promise<VoucherLookup[]> {
  return (await adminApi.get<LookupDto[]>(ADMIN_API.lookup, { query: { code } })).map(toLookup);
}

export type RemovalScope = AdminRemoval["scope"];

export async function removeVouchers(scope: RemovalScope, ref: string): Promise<AdminRemoval> {
  return toRemoval(await adminApi.post(ADMIN_API.removals, { scope, ref }));
}

export async function undoRemoval(id: string): Promise<AdminRemoval> {
  return toRemoval(await adminApi.post(ADMIN_API.undoRemoval(id)));
}

/** The rejected rows of a batch as CSV text (a plain-text response, so it bypasses the JSON envelope client). */
export async function fetchBatchErrorsCsv(id: string): Promise<{ filename: string; body: string }> {
  const token = await readAdminToken();
  const response = await fetch(`${serverEnv.apiBaseUrl.replace(/\/+$/, "")}${ADMIN_API.batchErrorsCsv(id)}`, {
    headers: { Authorization: token ? `Bearer ${token}` : "" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`errors.csv failed with ${response.status}`);
  return { filename: `errors-${id}.csv`, body: await response.text() };
}
