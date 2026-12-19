import type { Metadata } from "next";

import { DownloadReport } from "@/components/admin/download-report";
import { TaskGroup } from "@/components/admin/task-list";
import { isApiError } from "@/lib/api/errors";
import { buildOverview } from "@/lib/admin/overview-tasks";
import { listAlerts } from "@/services/admin/dashboard.service";
import { listVoucherFeeds } from "@/services/admin/feeds.service";
import { getAdminOptions } from "@/services/admin/options.service";
import { listPartners, listRewards, listStock } from "@/services/admin/rewards.service";
import { listBatches } from "@/services/admin/vouchers.service";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  const now = new Date();
  const [alerts, stock, partners, rewards, batches, feeds, options] = await Promise.all([
    listAlerts(),
    listStock(),
    listPartners(),
    listRewards(),
    listBatches({ pageSize: 50 }),
    listVoucherFeeds().catch((error: unknown) => {
      if (isApiError(error) && error.isNotFound) return [];
      throw error;
    }),
    getAdminOptions(),
  ]);
  const { urgent, watch, done } = buildOverview({ alerts, stock, partners, rewards, batches: batches.items, feeds, now });
  const open = urgent.length + watch.length;
  const total = open + done.length;

  return (
    <>
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="admin-title text-[30px] leading-[1.1] sm:text-[40px] md:whitespace-nowrap">
            {open === 0 ? (
              "Nothing needs you today"
            ) : (
              <>
                <span className="text-(--a-red)">{open}</span> {open === 1 ? "thing needs" : "things need"} you today
              </>
            )}
          </h1>
          <p className="text-base leading-[1.4] text-(--a-muted)">
            {urgent.length} urgent · {watch.length} to keep an eye on · {done.length} already done
          </p>
        </div>
        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between md:shrink-0 md:flex-col md:items-end">
          <DownloadReport partners={partners} rewards={rewards} options={options} now={now.toISOString()} />
          <div className="flex flex-col gap-2 md:items-end">
            <p className="whitespace-nowrap text-base font-medium leading-[1.2]">
              {done.length} of {total} done
            </p>
            <div className="flex gap-1" aria-hidden>
              {Array.from({ length: Math.min(total, 12) }, (_, i) => (
                <span key={i} className={`h-2 w-4 rounded-xl ${i < done.length ? "bg-(--a-green)" : "bg-(--a-fill)"}`} />
              ))}
            </div>
          </div>
        </div>
      </header>
      <TaskGroup title="Urgent" hint="Do these first" tasks={urgent} primaryFirst />
      <TaskGroup title="Keep an eye on" hint="Not urgent, but soon" tasks={watch} />
      <TaskGroup title="Done today" tasks={done} done />
      {total === 0 ? <p className="text-base text-(--a-muted)">All clear. New items show up here as stock, uploads and dates need attention.</p> : null}
    </>
  );
}
