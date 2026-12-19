import "server-only";

import { serverEnv } from "@/config/env.server";
import { ADMIN_API } from "@/constants/admin";
import { adminApi } from "@/lib/admin/api";
import { readAdminToken } from "@/lib/admin/session";
import type { AdminAlert, AuditEntry } from "@/types/admin";

import { toAlert, toAudit, toPaged, type PageDto } from "./mappers";

export async function listAlerts(): Promise<AdminAlert[]> {
  return ((await adminApi.get<Parameters<typeof toAlert>[0][]>(ADMIN_API.alerts)) ?? []).map(toAlert);
}

export async function listRecentAudit(pageSize = 20): Promise<AuditEntry[]> {
  const dto = await adminApi.get<PageDto<Parameters<typeof toAudit>[0]>>(ADMIN_API.auditLogs, { query: { page_size: pageSize } });
  return toPaged(dto, toAudit).items;
}

export async function listAudit(query: { entityType?: string; entityId?: string; page?: number; pageSize?: number }) {
  const dto = await adminApi.get<PageDto<Parameters<typeof toAudit>[0]>>(ADMIN_API.auditLogs, {
    query: { entity_type: query.entityType, entity_id: query.entityId, page: query.page, page_size: query.pageSize },
  });
  return toPaged(dto, toAudit);
}

/** Who last changed a reward, from the audit log (anyone else gets undefined). */
export async function getLastEdit(entityType: string, entityId: string): Promise<{ by: string; at: string } | undefined> {
  try {
    const dto = await adminApi.get<PageDto<Parameters<typeof toAudit>[0]>>(ADMIN_API.auditLogs, { query: { entity_type: entityType, entity_id: entityId, page_size: 1 } });
    const hit = toPaged(dto, toAudit).items[0];
    return hit ? { by: hit.actorEmail, at: hit.createdAt } : undefined;
  } catch {
    return undefined;
  }
}

export interface ReportRequest {
  period: string;
  from?: string;
  to?: string;
  partnerId?: string;
  region?: string;
  tier?: string;
  rewardId?: string;
  status?: string;
}

/** Streams the voucher-level Excel report from the backend (one row per voucher). */
export async function fetchVoucherReport(request: ReportRequest): Promise<Response> {
  const token = await readAdminToken();
  const query = new URLSearchParams({ period: request.period });
  const optional: [string, string | undefined][] = [
    ["from", request.from],
    ["to", request.to],
    ["partner_id", request.partnerId],
    ["region", request.region],
    ["tier", request.tier],
    ["reward_id", request.rewardId],
    ["status", request.status],
  ];
  for (const [key, value] of optional) if (value) query.set(key, value);
  return fetch(`${serverEnv.apiBaseUrl.replace(/\/+$/, "")}${ADMIN_API.voucherReport}?${query.toString()}`, {
    headers: { Authorization: token ? `Bearer ${token}` : "" },
    cache: "no-store",
  });
}
