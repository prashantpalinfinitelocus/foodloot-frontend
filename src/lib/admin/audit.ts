import type { AuditEntry } from "@/types/admin";

/** Plain-English names for the audit actions the backend records. An unknown action falls back to its own code. */
const ACTIONS: Record<string, string> = {
  "reward.create": "Created a reward",
  "reward.update": "Edited a reward",
  "reward.pause": "Paused a reward",
  "reward.resume": "Resumed a reward",
  "reward.delete": "Deleted a reward",
  "partner.create": "Added a partner",
  "partner.update": "Edited a partner",
  "partner.delete": "Deleted a partner",
  "coupon_batch.upload": "Uploaded a voucher file",
  "coupon_batch.publish": "Published vouchers",
  "coupon_batch.cancel": "Cancelled a voucher file",
  "coupon_batch.delete": "Deleted a voucher file",
  "coupon.remove": "Removed vouchers",
  "coupon.undo_removal": "Restored removed vouchers",
  "voucher_feed.create": "Added an API link",
  "voucher_feed.delete": "Removed an API link",
  "report.voucher_download": "Downloaded the voucher report",
  "media.upload": "Uploaded an image",
};

const FIELDS: Record<string, string> = {
  name: "Name",
  tier: "Tier",
  offer_text: "Offer text",
  subtitle: "Subtitle",
  minimum_order: "Minimum order",
  face_value_inr: "Face value (₹)",
  coupons_per_claim: "Vouchers per claim",
  coin_cost: "Points cost",
  daily_limit: "Daily limit",
  monthly_limit: "Monthly limit",
  terms: "Terms",
  image_url: "Card image",
  regions: "Regions",
  starts_at: "Starts",
  ends_at: "Ends",
  low_stock_level: "Low-stock level",
  sort_order: "Sort order",
};

export function actionLabel(action: string): string {
  return ACTIONS[action] ?? action;
}

const show = (value: unknown): string => (Array.isArray(value) ? value.join(", ") || "none" : String(value ?? "none"));

/** One line per changed field ("Points cost: 150 → 200"); other entries list their recorded details. */
export function describeChanges(entry: AuditEntry): string[] {
  const meta = entry.metadata;
  const changes = meta.changes;
  if (changes && typeof changes === "object") {
    return Object.entries(changes as Record<string, { from?: unknown; to?: unknown }>).map(
      ([field, change]) => `${FIELDS[field] ?? field}: ${show(change.from)} → ${show(change.to)}`,
    );
  }
  return Object.entries(meta)
    .filter(([, value]) => value !== null && typeof value !== "object")
    .map(([key, value]) => `${key.replace(/_/g, " ")}: ${show(value)}`);
}
