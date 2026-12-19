import type { ReactNode } from "react";

import { tierLabel, type Tier, VOUCHER_STATUS_LABEL, type VoucherStatus } from "@/constants/admin";
import { cn } from "@/lib/utils/cn";
import type { RewardDisplayStatus } from "@/types/admin";

export function TierPill({ tier }: { tier: Tier }) {
  return (
    <span className="inline-flex h-7 items-center rounded-full border border-(--a-line) bg-white px-3 text-xs font-bold uppercase tracking-[0.72px] text-(--a-ink) shadow-(--a-elev-1)">
      {tierLabel(tier)}
    </span>
  );
}

type Tone = "green" | "grey" | "amber" | "red" | "dark";

const DOT: Record<Tone, string> = {
  green: "bg-(--a-green)",
  grey: "bg-[#9a9a9a]",
  amber: "bg-(--a-amber)",
  red: "bg-(--a-red)",
  dark: "bg-(--a-ink)",
};

/** A status as a dot and a label (reward list). */
export function StatusDot({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-(--a-ink)">
      <span className={cn("size-2 rounded-full", DOT[tone])} aria-hidden />
      {children}
    </span>
  );
}

const REWARD_STATUS: Record<RewardDisplayStatus, [string, string]> = {
  live: ["Live", "bg-(--a-green-soft) text-(--a-green)"],
  paused: ["Paused", "bg-[rgba(245,163,0,0.16)] text-[#9a6400]"],
  sold_out: ["Sold out", "bg-(--a-red-soft) text-(--a-red)"],
  scheduled: ["Scheduled", "bg-[rgba(0,100,145,0.12)] text-[#006491]"],
  ended: ["Ended", "bg-(--a-fill) text-(--a-muted)"],
  needs_details: ["Needs details", "bg-[rgba(245,163,0,0.16)] text-[#9a6400]"],
};

/** A reward's status in the Rewards list: one distinct pill each for Live, Paused, Sold out, Scheduled, Ended and Needs details. */
export function RewardStatusPill({ status }: { status: RewardDisplayStatus }) {
  const [label, tone] = REWARD_STATUS[status];
  return <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium", tone)}>{label}</span>;
}

const PILL: Record<VoucherStatus | "staged" | "cancelled" | "published", string> = {
  available: "bg-(--a-green-soft) text-(--a-green)",
  reserved: "bg-[rgba(245,163,0,0.16)] text-[#9a6400]",
  issued: "bg-(--a-fill) text-(--a-ink)",
  expired: "bg-(--a-fill) text-(--a-muted)",
  removed: "bg-(--a-red-soft) text-(--a-red)",
  staged: "bg-[rgba(245,163,0,0.16)] text-[#9a6400]",
  cancelled: "bg-(--a-fill) text-(--a-muted)",
  published: "bg-(--a-green-soft) text-(--a-green)",
};

/** Voucher / upload status chip: Available, Reserved, Issued, Expired, Removed (PRD v7 section 14). */
export function StatusPill({ status }: { status: VoucherStatus | "staged" | "cancelled" | "published" }) {
  const label = status === "cancelled" ? "Cancelled" : status === "published" ? "Live" : VOUCHER_STATUS_LABEL[status];
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full px-3 text-xs font-bold", PILL[status])}>{label}</span>
  );
}

const REWARD_DOT: Record<RewardDisplayStatus, [string, Tone]> = {
  live: ["Live", "dark"],
  paused: ["Paused", "amber"],
  sold_out: ["Sold out", "grey"],
  scheduled: ["Scheduled", "grey"],
  ended: ["Ended", "grey"],
  needs_details: ["Needs details", "amber"],
};

/** A reward's status in the Rewards list as a dot and a label (Figma 02). */
export function RewardStatusDot({ status }: { status: RewardDisplayStatus }) {
  const [label, tone] = REWARD_DOT[status];
  return <StatusDot tone={tone}>{label}</StatusDot>;
}
