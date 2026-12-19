import { CAMPAIGN } from "@/constants/admin";

export interface ReportSelection {
  period: string;
  from: string;
  to: string;
  partnerId: string;
  region: string;
  tier: string;
  rewardId: string;
  status: string;
}

/** The /admin/report URL for a chosen period and optional filters (empty filters are left out). */
export function reportHref(sel: ReportSelection): string {
  const q = new URLSearchParams({ period: sel.period });
  if (sel.period === "custom") {
    q.set("from", sel.from);
    q.set("to", sel.to);
  }
  const filters: [string, string][] = [
    ["partner_id", sel.partnerId],
    ["region", sel.region],
    ["tier", sel.tier],
    ["reward_id", sel.rewardId],
    ["status", sel.status],
  ];
  for (const [key, value] of filters) if (value) q.set(key, value);
  return `/admin/report?${q.toString()}`;
}

export function reportError(sel: Pick<ReportSelection, "period" | "from" | "to">): string | undefined {
  if (sel.period !== "custom") return undefined;
  if (!sel.from || !sel.to) return "Pick both dates.";
  if (sel.from > sel.to) return "The start date must be before the end date.";
  return undefined;
}

const DAY_MS = 86_400_000;
const istParts = (ms: number) => {
  const d = new Date(ms + 5.5 * 3_600_000);
  return { day: d.getUTCDate(), month: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(d) };
};

/** The date range a period covers, as shown under its name in the download popover (Figma 01a): "8–14 Jul", "15 Jun – 14 Jul". */
export function periodRange(period: string, now: Date, campaignStart: string = CAMPAIGN.start, campaignEnd: string = CAMPAIGN.end): string {
  const to = istParts(now.getTime());
  if (period === "last_7_days" || period === "last_30_days") {
    const from = istParts(now.getTime() - (period === "last_7_days" ? 6 : 29) * DAY_MS);
    return from.month === to.month ? `${from.day}–${to.day} ${to.month}` : `${from.day} ${from.month} – ${to.day} ${to.month}`;
  }
  if (period === "campaign") {
    // The whole campaign is its own start..end (what the backend exports), whatever today is: before launch there is no "1 Jan – today".
    const start = istParts(Date.parse(`${campaignStart}T00:00:00Z`));
    const end = istParts(Date.parse(`${campaignEnd}T00:00:00Z`));
    return `${start.day} ${start.month} – ${end.day} ${end.month}`;
  }
  return "Choose a start and end";
}
