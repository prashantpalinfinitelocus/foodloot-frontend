import { ADMIN_ROUTES } from "@/constants/admin";
import type { AdminAlert, AdminBatch, AdminPartner, AdminReward, AdminStock, VoucherFeed } from "@/types/admin";

import { daysBetween, formatNumber, plural } from "./format";

export type TaskLead =
  | { kind: "partner"; name: string; color: string; logoUrl?: string }
  | { kind: "icon"; icon: "file" | "calendar" | "refresh" | "check"; tone: "red" | "grey" | "green" };

export interface OverviewTask {
  id: string;
  lead: TaskLead;
  title: string;
  detail: string;
  figure?: string;
  figureTone: "red" | "ink";
  action?: { label: string; href: string };
}

export interface OverviewInput {
  alerts: AdminAlert[];
  stock: AdminStock[];
  partners: AdminPartner[];
  rewards: AdminReward[];
  batches: AdminBatch[];
  feeds: VoucherFeed[];
  now: Date;
}

export interface OverviewGroups {
  urgent: OverviewTask[];
  watch: OverviewTask[];
  done: OverviewTask[];
}

const MAX_DONE = 5;

/** Maps the route hint the backend sends (rewards/<id>/vouchers, coupon-batches/<id> ...) to an admin URL. */
export function alertHref(action: AdminAlert["action"]): string {
  const [area, id, tail] = action.target.split("/");
  if (area === "rewards" && id && tail === "edit") return ADMIN_ROUTES.reward(id);
  if (area === "rewards" && id && tail === "vouchers") {
    return /^add/i.test(action.label) ? `${ADMIN_ROUTES.addVouchers}?reward=${encodeURIComponent(id)}` : `${ADMIN_ROUTES.vouchers}?reward=${encodeURIComponent(id)}`;
  }
  if (area === "coupon-batches" && id) return ADMIN_ROUTES.checkBatch(id);
  if (area === "voucher-feeds") return `${ADMIN_ROUTES.addVouchers}?mode=api`;
  return ADMIN_ROUTES.vouchers;
}

/**
 * The Overview list. Grouping, copy and action come from GET /admin/dashboard/alerts; this only adds the big
 * figure on the right (days left, rows, hours...) and the partner badge, from data the page already has.
 */
export function buildOverview(input: OverviewInput): OverviewGroups {
  const { alerts, stock, partners, rewards, batches, feeds, now } = input;
  const stockById = new Map(stock.map((s) => [s.rewardId, s]));
  const rewardById = new Map(rewards.map((r) => [r.id, r]));
  const partnerById = new Map(partners.map((p) => [p.id, p]));
  const batchById = new Map(batches.map((b) => [b.id, b]));
  const feedById = new Map(feeds.map((f) => [f.id, f]));

  const groups: OverviewGroups = { urgent: [], watch: [], done: [] };

  for (const alert of alerts) {
    const s = alert.ref ? stockById.get(alert.ref) : undefined;
    const reward = alert.ref ? rewardById.get(alert.ref) : undefined;
    const partner = partnerById.get(s?.partnerId ?? reward?.partnerId ?? "");
    const hasPartner = Boolean(partner) && !["failed_upload", "feed_not_synced", "feed_synced", "upload_published"].includes(alert.kind);

    let lead: TaskLead;
    let figure: string | undefined;
    switch (alert.kind) {
      case "sold_out":
        figure = "0 left";
        break;
      case "stock_running_out":
        figure = s?.daysLeft !== undefined ? plural(Math.max(1, Math.ceil(s.daysLeft)), "day") : undefined;
        break;
      case "low_stock":
        figure = s ? `${formatNumber(s.available)} left` : undefined;
        break;
      case "expiring_soon":
        figure = s ? formatNumber(s.expiringSoon) : undefined;
        break;
      case "failed_upload": {
        const batch = alert.ref ? batchById.get(alert.ref) : undefined;
        figure = batch ? plural(batch.errorRows, "row") : undefined;
        break;
      }
      case "reward_ends_soon":
        figure = reward ? plural(Math.max(0, daysBetween(now, reward.endsAt)), "day") : undefined;
        break;
      case "feed_not_synced": {
        const feed = alert.ref ? feedById.get(alert.ref) : undefined;
        figure = feed ? `${feed.hoursSinceSync} h` : undefined;
        break;
      }
      case "upload_published":
      case "feed_synced": {
        const count = /([\d,]+)\s+vouchers?/i.exec(alert.detail)?.[1];
        figure = count;
        break;
      }
      default:
        break;
    }

    if (hasPartner && partner) lead = { kind: "partner", name: partner.name, color: partner.brandColor || "#6b6b6b", logoUrl: partner.logoUrl || undefined };
    else if (alert.kind === "failed_upload") lead = { kind: "icon", icon: "file", tone: "red" };
    else if (alert.kind === "reward_ends_soon") lead = { kind: "icon", icon: "calendar", tone: "grey" };
    else if (alert.kind.startsWith("feed")) lead = { kind: "icon", icon: "refresh", tone: alert.group === "done" ? "green" : "grey" };
    else lead = { kind: "icon", icon: alert.group === "done" ? "check" : "file", tone: alert.group === "done" ? "green" : "grey" };

    const task: OverviewTask = {
      id: `${alert.kind}:${alert.ref ?? alert.title}`,
      lead,
      title: alert.title,
      detail: alert.detail,
      figure,
      figureTone: alert.group === "urgent" ? "red" : "ink",
      action: alert.action.label ? { label: alert.action.label, href: alertHref(alert.action) } : undefined,
    };
    groups[alert.group].push(task);
  }

  groups.done = groups.done.slice(0, MAX_DONE);
  return groups;
}
