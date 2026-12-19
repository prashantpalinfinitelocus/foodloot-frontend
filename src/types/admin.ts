import type { Region, Tier, VoucherStatus } from "@/constants/admin";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface AdminPartner {
  id: string;
  slug: string;
  name: string;
  logoUrl: string;
  /** Where users order from this partner (https), or "". */
  orderUrl?: string;
  brandColor: string;
  showLowStock: boolean;
  active: boolean;
}

export interface PartnerInput {
  slug: string;
  name: string;
  logoUrl: string;
  orderUrl?: string;
  brandColor: string;
  showLowStock: boolean;
  active: boolean;
}

/** What POST /admin/uploads returns for a stored picture. */
export interface UploadedImage {
  url: string;
  name: string;
  contentType: string;
  size: number;
}

/** `needs_details`: the reward can't be published until its details are finished (the Overview's "waiting for details"). */
export type RewardDisplayStatus = "live" | "paused" | "sold_out" | "scheduled" | "ended" | "needs_details";

export type RewardStatus = "active" | "paused";

export interface AdminReward {
  id: string;
  partnerId: string;
  name: string;
  tier: Tier;
  offerText: string;
  subtitle: string;
  minimumOrder: string;
  faceValueInr: number;
  couponsPerClaim: number;
  pointsCost: number;
  dailyLimit?: number;
  monthlyLimit?: number;
  terms: string;
  imageUrl: string;
  detailsComplete: boolean;
  regions: Region[];
  startsAt: string;
  endsAt: string;
  status: RewardStatus;
  /** The backend `status` when it sends one (live, paused, sold_out, scheduled, ended). */
  apiStatus?: RewardDisplayStatus;
  lowStockLevel: number;
  sortOrder: number;
  updatedAt: string;
}

export interface RewardInput {
  partnerId: string;
  name: string;
  tier: Tier;
  offerText: string;
  subtitle: string;
  minimumOrder: string;
  faceValueInr: number;
  couponsPerClaim: number;
  pointsCost: number;
  dailyLimit?: number;
  monthlyLimit?: number;
  terms: string;
  imageUrl: string;
  regions: Region[];
  startsAt: string;
  endsAt: string;
  lowStockLevel: number;
}

export interface AdminStock {
  rewardId: string;
  rewardName: string;
  partnerId: string;
  partnerName: string;
  tier: Tier;
  available: number;
  expiringSoon: number;
  lowLevel: number;
  low: boolean;
  daysLeft?: number;
}

/** A reward row of the Rewards table: the reward joined with its partner and stock. */
export interface RewardRow extends AdminReward {
  partnerName: string;
  stock: number;
  stockLow: boolean;
  displayStatus: RewardDisplayStatus;
}

/** A ready row of an upload, with the file row number errors use too. */
export interface BatchSample {
  row: number;
  code: string;
  rewardId: string;
  expiresAt: string;
}

export interface RowError {
  row: number;
  code: string;
  reason: string;
}

export type BatchStatus = "staged" | "published" | "cancelled";

export interface BatchReward {
  rewardId: string;
  rewardName: string;
  valid: number;
}

export interface AdminBatch {
  id: string;
  /** Empty when one file spanned several rewards. */
  rewardId: string;
  partnerId: string;
  source: "file" | "api";
  uploadedBy: string;
  feedId?: string;
  rewards: BatchReward[];
  fileName: string;
  status: BatchStatus;
  totalRows: number;
  validRows: number;
  errorRows: number;
  errors: RowError[];
  /** The first ready rows in file order. */
  samples: BatchSample[];
  createdAt: string;
  publishedAt?: string;
}

export interface AdminVoucher {
  id: string;
  rewardId: string;
  partnerId: string;
  batchId?: string;
  code: string;
  status: VoucherStatus | "staged";
  expiresAt: string;
  issuedAt?: string;
}

export interface VoucherHistoryEvent {
  status: string;
  label: string;
  at: string;
  note?: string;
}

export interface VoucherLookup {
  voucher: AdminVoucher;
  status: AdminVoucher["status"];
  rewardName: string;
  partner: string;
  expiresAt: string;
  batch?: { id: string; fileName: string; source: "file" | "api"; uploadedAt: string; uploadedBy?: string; publishedAt?: string };
  userMobile?: string;
  issuedAt?: string;
  pointsPaid?: number;
  claimId?: string;
  lootSetId?: string;
  history: VoucherHistoryEvent[];
}

export interface AdminRemoval {
  id: string;
  scope: "code" | "batch" | "reward" | "partner";
  ref: string;
  removed: number;
  createdAt: string;
  undoneAt?: string;
}

export type AlertSeverity = "info" | "warning" | "critical";

export type AlertGroup = "urgent" | "watch" | "done";

export interface AdminAlert {
  group: AlertGroup;
  kind: string;
  title: string;
  detail: string;
  action: { label: string; target: string };
  ref?: string;
  severity: AlertSeverity;
  message: string;
}

export interface AdminOption<V extends string = string> {
  value: V;
  label: string;
}

export interface AdminOptions {
  tiers: { key: Tier; unlockPoints: number; minPoints?: number; maxPoints?: number }[];
  regions: AdminOption<Region>[];
  rewardStatuses: AdminOption[];
  voucherStatuses: AdminOption[];
  reportPeriods: AdminOption[];
}

export interface VoucherFeed {
  id: string;
  partnerId: string;
  rewardId?: string;
  name: string;
  url: string;
  hasAccessKey: boolean;
  active: boolean;
  lastSyncedAt?: string;
  hoursSinceSync: number;
  lastError?: string;
  lastNewVouchers: number;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface BatchPreview {
  batch: AdminBatch;
  reward?: AdminReward;
}
