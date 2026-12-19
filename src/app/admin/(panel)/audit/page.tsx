import type { Metadata } from "next";

import { DataTable, EmptyRow, Td, Th } from "@/components/admin/data-table";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { ADMIN_ROUTES } from "@/constants/admin";
import { actionLabel, describeChanges } from "@/lib/admin/audit";
import { formatDateTime } from "@/lib/admin/format";
import { listAudit } from "@/services/admin/dashboard.service";

export const metadata: Metadata = { title: "Audit log" };

const PAGE_SIZE = 25;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const entityType = first(params.type)?.trim() || undefined;
  const entityId = first(params.id)?.trim() || undefined;
  const page = Math.max(1, Number.parseInt(first(params.page) ?? "1", 10) || 1);
  const result = await listAudit({ entityType, entityId, page, pageSize: PAGE_SIZE });
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const hrefFor = (n: number) => {
    const qs = new URLSearchParams();
    if (entityType) qs.set("type", entityType);
    if (entityId) qs.set("id", entityId);
    if (n > 1) qs.set("page", String(n));
    return qs.size ? `${ADMIN_ROUTES.audit}?${qs}` : ADMIN_ROUTES.audit;
  };

  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle={entityId ? "Every change made to this record: who, what and when." : "Every change to rewards, vouchers and partners: who, what and when."}
        breadcrumb={entityId ? [{ label: "Audit log", href: ADMIN_ROUTES.audit }, { label: "History" }] : undefined}
      />
      <DataTable>
        <thead>
          <tr>
            <Th>When</Th>
            <Th>Who</Th>
            <Th>What</Th>
            <Th>Details</Th>
          </tr>
        </thead>
        <tbody>
          {result.items.length === 0 ? (
            <EmptyRow colSpan={4}>No changes recorded yet.</EmptyRow>
          ) : (
            result.items.map((entry) => (
              <tr key={entry.id}>
                <Td className="whitespace-nowrap text-sm">{formatDateTime(entry.createdAt)}</Td>
                <Td className="text-sm">{entry.actorEmail}</Td>
                <Td className="text-sm font-medium">{actionLabel(entry.action)}</Td>
                <Td className="text-sm text-(--a-muted)">
                  {describeChanges(entry).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </DataTable>
      <Pagination page={page} pages={pages} shown={result.items.length} total={result.total} hrefFor={hrefFor} />
    </>
  );
}
