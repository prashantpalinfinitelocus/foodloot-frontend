import { TIER_POINTS, tierBand } from "@/constants/tiers";

export const ADMIN_COOKIE = "fl_admin_access";

export const ADMIN_ROUTES = {
  home: "/admin",
  login: "/admin/login",
  /** Clears an admin token the backend rejected, then opens the login page. */
  sessionExpired: "/admin/session-expired",
  rewards: "/admin/rewards",
  newReward: "/admin/rewards/new",
  reward: (id: string) => `/admin/rewards/${encodeURIComponent(id)}`,
  vouchers: "/admin/vouchers",
  lookup: "/admin/vouchers/lookup",
  addVouchers: "/admin/vouchers/add",
  checkBatch: (id: string) => `/admin/vouchers/check/${encodeURIComponent(id)}`,
  newPartner: "/admin/partners/new",
  partner: (id: string) => `/admin/partners/${encodeURIComponent(id)}`,
  cardPreview: "/admin/card-preview",
  audit: "/admin/audit",
  history: (entityType: string, entityId: string) => `/admin/audit?type=${encodeURIComponent(entityType)}&id=${encodeURIComponent(entityId)}`,
} as const;

export const ADMIN_API = {
  login: "/admin/auth/login",
  me: "/admin/me",
  options: "/admin/options",
  partners: "/admin/partners",
  partner: (id: string) => `/admin/partners/${encodeURIComponent(id)}`,
  partnerDelete: (id: string) => `/admin/partners/${encodeURIComponent(id)}/delete`,
  uploads: "/admin/uploads",
  rewards: "/admin/rewards",
  reward: (id: string) => `/admin/rewards/${encodeURIComponent(id)}`,
  rewardDelete: (id: string) => `/admin/rewards/${encodeURIComponent(id)}/delete`,
  rewardPause: (id: string) => `/admin/rewards/${encodeURIComponent(id)}/pause`,
  rewardResume: (id: string) => `/admin/rewards/${encodeURIComponent(id)}/resume`,
  batches: "/admin/coupon-batches",
  batch: (id: string) => `/admin/coupon-batches/${encodeURIComponent(id)}`,
  batchDelete: (id: string) => `/admin/coupon-batches/${encodeURIComponent(id)}/delete`,
  batchErrorsCsv: (id: string) => `/admin/coupon-batches/${encodeURIComponent(id)}/errors.csv`,
  batchPublish: (id: string) => `/admin/coupon-batches/${encodeURIComponent(id)}/publish`,
  batchCancel: (id: string) => `/admin/coupon-batches/${encodeURIComponent(id)}/cancel`,
  coupons: "/admin/coupons",
  lookup: "/admin/coupons/lookup",
  removals: "/admin/coupon-removals",
  undoRemoval: (id: string) => `/admin/coupon-removals/${encodeURIComponent(id)}/undo`,
  stock: "/admin/stock",
  alerts: "/admin/dashboard/alerts",
  auditLogs: "/admin/audit-logs",
  report: (period: string) => `/admin/reports/${encodeURIComponent(period)}`,
  feeds: "/admin/voucher-feeds",
  feed: (id: string) => `/admin/voucher-feeds/${encodeURIComponent(id)}`,
  feedDelete: (id: string) => `/admin/voucher-feeds/${encodeURIComponent(id)}/delete`,
  feedSync: (id: string) => `/admin/voucher-feeds/${encodeURIComponent(id)}/sync`,
  voucherReport: "/admin/reports/voucher",
} as const;

export const TIERS = ["treat", "bite", "feast", "loot"] as const;
export type Tier = (typeof TIERS)[number];

export const tierLabel = (tier: string): string => tier.charAt(0).toUpperCase() + tier.slice(1);

export const REGIONS = ["all", "south_west", "north_east"] as const;
export type Region = (typeof REGIONS)[number];


export const VOUCHER_STATUSES = ["available", "reserved", "issued", "expired", "removed"] as const;
export type VoucherStatus = (typeof VOUCHER_STATUSES)[number];
/** Used when GET /admin/options is unavailable; the live lists come from the backend (see getAdminOptions). */
export const VOUCHER_STATUS_LABEL: Record<VoucherStatus | "staged", string> = {
  available: "Available",
  reserved: "Reserved",
  issued: "Issued",
  expired: "Expired",
  removed: "Removed",
  staged: "Staged",
};

/** Campaign window. GET /admin/settings does not expose dates yet, so the sidebar card and the new-reward date defaults read it from here. */
export const CAMPAIGN = { start: "2027-01-01", end: "2027-12-31", startLabel: "1 Jan 2027", endLabel: "31 Dec 2027" } as const;
/** "Alert me below" for a new reward (Figma 04). */
export const DEFAULT_LOW_STOCK_LEVEL = 500;
export const ADMIN_PAGE_SIZE = 8;

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

/** Card pictures and partner logos: uploaded through POST /admin/uploads or pasted as a link. */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg";
export const IMAGE_TYPES: Record<string, string> = {
  "image/png": "PNG",
  "image/jpeg": "JPG",
  "image/webp": "WebP",
  "image/svg+xml": "SVG",
};
export const ACCEPTED_VOUCHER_FILE = /\.(csv|xlsx|json)$/i;

export const MAX_VOUCHER_ROWS = 50_000;
export const ACCEPTED_VOUCHER_TYPES = ".csv,.xlsx,.json";

/** Fallback for GET /admin/options so the panel still works against a backend that predates it. */
export const DEFAULT_ADMIN_OPTIONS = {
  tiers: [
    { key: "treat", unlockPoints: TIER_POINTS.treat, minPoints: tierBand("treat").min, maxPoints: tierBand("treat").max },
    { key: "bite", unlockPoints: TIER_POINTS.bite, minPoints: tierBand("bite").min, maxPoints: tierBand("bite").max },
    { key: "feast", unlockPoints: TIER_POINTS.feast, minPoints: tierBand("feast").min, maxPoints: tierBand("feast").max },
    { key: "loot", unlockPoints: TIER_POINTS.loot, minPoints: tierBand("loot").min, maxPoints: tierBand("loot").max },
  ],
  regions: [
    { value: "all", label: "All India" },
    { value: "south_west", label: "South & West" },
    { value: "north_east", label: "North & East" },
  ],
  rewardStatuses: [
    { value: "active", label: "Live" },
    { value: "paused", label: "Paused" },
    { value: "sold_out", label: "Sold out" },
  ],
  voucherStatuses: [
    { value: "available", label: "Available" },
    { value: "reserved", label: "Reserved" },
    { value: "issued", label: "Issued" },
    { value: "expired", label: "Expired" },
    { value: "removed", label: "Removed" },
  ],
  reportPeriods: [
    { value: "last_7_days", label: "Last 7 days" },
    { value: "last_30_days", label: "Last 30 days" },
    { value: "campaign", label: "Whole campaign" },
    { value: "custom", label: "Pick dates" },
  ],
} as const;
