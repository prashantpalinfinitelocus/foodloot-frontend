import { CAMPAIGN } from "@/constants/admin";

export interface CampaignProgress {
  phase: "upcoming" | "live" | "ended";
  day: number;
  totalDays: number;
  /** 0..1 share of the campaign that has passed. */
  ratio: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Day N of the campaign for the sidebar card. The dates are IST calendar days, compared as UTC midnights. */
export function campaignProgress(now: Date, start = CAMPAIGN.start, end = CAMPAIGN.end): CampaignProgress {
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${end}T00:00:00Z`);
  const totalDays = Math.round((to - from) / DAY_MS) + 1;
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const today = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  if (today < from) return { phase: "upcoming", day: 0, totalDays, ratio: 0 };
  if (today > to) return { phase: "ended", day: totalDays, totalDays, ratio: 1 };
  const day = Math.round((today - from) / DAY_MS) + 1;
  return { phase: "live", day, totalDays, ratio: day / totalDays };
}
