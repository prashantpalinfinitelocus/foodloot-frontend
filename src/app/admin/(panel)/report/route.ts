import { NextResponse, type NextRequest } from "next/server";

import { readAdminToken } from "@/lib/admin/session";
import { fetchVoucherReport } from "@/services/admin/dashboard.service";

export const dynamic = "force-dynamic";

const PERIODS = new Set(["last_7_days", "last_30_days", "campaign", "custom"]);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[\w-]{1,64}$/;

const clean = (value: string | null, pattern: RegExp): string | undefined => (value && pattern.test(value) ? value : undefined);

/** Streams the voucher-level Excel report with the admin token, which never reaches client code. */
export async function GET(request: NextRequest) {
  if (!(await readAdminToken())) return new NextResponse("Unauthorized", { status: 401 });
  const q = request.nextUrl.searchParams;
  const period = q.get("period") ?? "";
  if (!PERIODS.has(period)) return new NextResponse("Unknown period", { status: 400 });
  const from = clean(q.get("from"), DAY);
  const to = clean(q.get("to"), DAY);
  if (period === "custom" && (!from || !to || from > to)) return new NextResponse("Pick a valid date range", { status: 400 });

  const upstream = await fetchVoucherReport({
    period,
    from,
    to,
    partnerId: clean(q.get("partner_id"), ID),
    region: clean(q.get("region"), ID),
    tier: clean(q.get("tier"), ID),
    rewardId: clean(q.get("reward_id"), ID),
    status: clean(q.get("status"), ID),
  });
  if (!upstream.ok) return new NextResponse("Report unavailable", { status: upstream.status === 401 ? 401 : upstream.status === 400 ? 400 : 502 });
  const headers = new Headers();
  headers.set("Content-Type", upstream.headers.get("content-type") ?? "application/octet-stream");
  const disposition = upstream.headers.get("content-disposition");
  if (disposition) headers.set("Content-Disposition", disposition);
  headers.set("Cache-Control", "no-store");
  return new NextResponse(upstream.body, { status: 200, headers });
}
