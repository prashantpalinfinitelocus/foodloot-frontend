import { REGIONS, TIERS, type Region, type Tier } from "@/constants/admin";
import type {
  AdminAlert,
  AdminOptions,
  VoucherFeed,
  AdminBatch,
  AdminPartner,
  AdminRemoval,
  AdminReward,
  AdminStock,
  AdminVoucher,
  AuditEntry,
  Paged,
  VoucherLookup,
} from "@/types/admin";

/* Wire shapes of the Go API (snake_case). Every backend call is mapped here so a changed contract touches one file. */
export interface RewardDto {
  id: string;
  partner_id: string;
  name: string;
  tier: string;
  offer_text: string;
  subtitle?: string;
  minimum_order?: string;
  face_value_inr: number;
  coupons_per_claim: number;
  coin_cost: number;
  daily_limit?: number | null;
  monthly_limit?: number | null;
  terms?: string;
  image_url?: string;
  details_complete?: boolean;
  regions?: string[] | null;
  starts_at: string;
  ends_at: string;
  status: string;
  low_stock_level: number;
  sort_order: number;
  updated_at: string;
}

export interface PartnerDto {
  id: string;
  slug: string;
  name: string;
  logo_url?: string;
  order_url?: string;
  brand_color?: string;
  show_low_stock: boolean;
  active: boolean;
}

export interface StockDto {
  reward_id: string;
  reward_name: string;
  partner_id: string;
  partner_name: string;
  tier: string;
  available: number;
  expiring_within_14_days: number;
  low_stock_level: number;
  low: boolean;
  days_of_stock_left?: number | null;
}

export interface BatchDto {
  id: string;
  reward_id?: string;
  partner_id?: string;
  source?: string;
  uploaded_by?: string;
  feed_id?: string;
  rewards?: { reward_id: string; reward_name: string; valid: number }[] | null;
  file_name: string;
  status: string;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  errors?: { row: number; code: string; reason: string }[] | null;
  samples?: { row: number; code: string; reward_id: string; expires_at: string }[] | null;
  created_at: string;
  published_at?: string | null;
}

export interface CouponDto {
  id: string;
  reward_id: string;
  partner_id: string;
  batch_id?: string;
  code: string;
  status: string;
  expires_at: string;
  issued_at?: string | null;
}

export interface LookupDto {
  coupon: CouponDto;
  status?: string;
  reward_name: string;
  partner: string;
  expires_at?: string;
  batch?: { id: string; file_name: string; source: string; uploaded_at: string; uploaded_by?: string; published_at?: string | null } | null;
  user_mobile?: string;
  issued_at?: string | null;
  points_paid?: number | null;
  claim_id?: string;
  loot_set_id?: string;
  history?: { status: string; label: string; at: string; note?: string }[] | null;
}

export interface PageDto<T> {
  items: T[] | null;
  total: number;
  page: number;
  page_size: number;
}

export function toTier(value: string): Tier {
  return (TIERS as readonly string[]).includes(value) ? (value as Tier) : "bite";
}

export function toRegions(values: string[] | null | undefined): Region[] {
  const known = (values ?? []).filter((v): v is Region => (REGIONS as readonly string[]).includes(v));
  return known.length ? known : ["all"];
}

export function toReward(dto: RewardDto): AdminReward {
  return {
    id: dto.id,
    partnerId: dto.partner_id,
    name: dto.name,
    tier: toTier(dto.tier),
    offerText: dto.offer_text,
    subtitle: dto.subtitle ?? "",
    minimumOrder: dto.minimum_order ?? "",
    faceValueInr: dto.face_value_inr,
    couponsPerClaim: dto.coupons_per_claim,
    pointsCost: dto.coin_cost,
    dailyLimit: dto.daily_limit ?? undefined,
    monthlyLimit: dto.monthly_limit ?? undefined,
    terms: dto.terms ?? "",
    imageUrl: dto.image_url ?? "",
    detailsComplete: dto.details_complete ?? true,
    regions: toRegions(dto.regions),
    startsAt: dto.starts_at,
    endsAt: dto.ends_at,
    status: dto.status === "paused" ? "paused" : "active",
    apiStatus: (["live", "paused", "sold_out", "scheduled", "ended"] as const).find((s) => s === dto.status),
    lowStockLevel: dto.low_stock_level,
    sortOrder: dto.sort_order,
    updatedAt: dto.updated_at,
  };
}

export function toPartner(dto: PartnerDto): AdminPartner {
  return {
    id: dto.id,
    slug: dto.slug,
    name: dto.name,
    logoUrl: dto.logo_url ?? "",
    orderUrl: dto.order_url ?? "",
    brandColor: dto.brand_color ?? "",
    showLowStock: dto.show_low_stock,
    active: dto.active,
  };
}

export function toStock(dto: StockDto): AdminStock {
  return {
    rewardId: dto.reward_id,
    rewardName: dto.reward_name,
    partnerId: dto.partner_id,
    partnerName: dto.partner_name,
    tier: toTier(dto.tier),
    available: dto.available,
    expiringSoon: dto.expiring_within_14_days,
    lowLevel: dto.low_stock_level,
    low: dto.low,
    daysLeft: dto.days_of_stock_left ?? undefined,
  };
}

export function toBatch(dto: BatchDto): AdminBatch {
  return {
    id: dto.id,
    rewardId: dto.reward_id ?? "",
    partnerId: dto.partner_id ?? "",
    source: dto.source === "api" ? "api" : "file",
    uploadedBy: dto.uploaded_by ?? "",
    feedId: dto.feed_id || undefined,
    rewards: (dto.rewards ?? []).map((r) => ({ rewardId: r.reward_id, rewardName: r.reward_name, valid: r.valid })),
    fileName: dto.file_name,
    status: dto.status === "published" || dto.status === "cancelled" ? dto.status : "staged",
    totalRows: dto.total_rows,
    validRows: dto.valid_rows,
    errorRows: dto.error_rows,
    errors: dto.errors ?? [],
    samples: (dto.samples ?? []).map((s) => ({ row: s.row, code: s.code, rewardId: s.reward_id, expiresAt: s.expires_at })),
    createdAt: dto.created_at,
    publishedAt: dto.published_at ?? undefined,
  };
}

export function toVoucher(dto: CouponDto): AdminVoucher {
  const known = ["staged", "available", "reserved", "issued", "expired", "removed"];
  return {
    id: dto.id,
    rewardId: dto.reward_id,
    partnerId: dto.partner_id,
    batchId: dto.batch_id || undefined,
    code: dto.code,
    status: (known.includes(dto.status) ? dto.status : "available") as AdminVoucher["status"],
    expiresAt: dto.expires_at,
    issuedAt: dto.issued_at ?? undefined,
  };
}

export function toLookup(dto: LookupDto): VoucherLookup {
  const voucher = toVoucher(dto.coupon);
  return {
    voucher,
    status: dto.status ? toVoucher({ ...dto.coupon, status: dto.status }).status : voucher.status,
    rewardName: dto.reward_name,
    partner: dto.partner,
    expiresAt: dto.expires_at ?? voucher.expiresAt,
    batch: dto.batch
      ? {
          id: dto.batch.id,
          fileName: dto.batch.file_name,
          source: dto.batch.source === "api" ? "api" : "file",
          uploadedAt: dto.batch.uploaded_at,
          uploadedBy: dto.batch.uploaded_by || undefined,
          publishedAt: dto.batch.published_at ?? undefined,
        }
      : undefined,
    userMobile: dto.user_mobile || undefined,
    issuedAt: dto.issued_at ?? voucher.issuedAt,
    pointsPaid: dto.points_paid ?? undefined,
    claimId: dto.claim_id || undefined,
    lootSetId: dto.loot_set_id || undefined,
    history: (dto.history ?? []).map((h) => ({ status: h.status, label: h.label, at: h.at, note: h.note || undefined })),
  };
}

export function toRemoval(dto: { id: string; scope: string; ref: string; removed: number; created_at: string; undone_at?: string | null }): AdminRemoval {
  return {
    id: dto.id,
    scope: dto.scope as AdminRemoval["scope"],
    ref: dto.ref,
    removed: dto.removed,
    createdAt: dto.created_at,
    undoneAt: dto.undone_at ?? undefined,
  };
}

export function toAlert(dto: Partial<AdminAlert> & { kind: string }): AdminAlert {
  const group = dto.group === "urgent" || dto.group === "done" ? dto.group : "watch";
  return {
    group,
    kind: dto.kind,
    title: dto.title || dto.message || dto.kind,
    detail: dto.detail ?? "",
    action: { label: dto.action?.label ?? "", target: dto.action?.target ?? "" },
    ref: dto.ref || undefined,
    severity: dto.severity ?? "info",
    message: dto.message ?? "",
  };
}

export interface FeedDto {
  id: string;
  partner_id: string;
  reward_id?: string;
  name?: string;
  url: string;
  has_access_key?: boolean;
  active?: boolean;
  last_synced_at?: string | null;
  hours_since_sync?: number;
  last_error?: string;
  last_new_vouchers?: number;
  created_at: string;
}

export function toFeed(dto: FeedDto): VoucherFeed {
  return {
    id: dto.id,
    partnerId: dto.partner_id,
    rewardId: dto.reward_id || undefined,
    name: dto.name ?? "",
    url: dto.url,
    hasAccessKey: dto.has_access_key ?? true,
    active: dto.active ?? true,
    lastSyncedAt: dto.last_synced_at ?? undefined,
    hoursSinceSync: dto.hours_since_sync ?? 0,
    lastError: dto.last_error || undefined,
    lastNewVouchers: dto.last_new_vouchers ?? 0,
    createdAt: dto.created_at,
  };
}

export interface OptionsDto {
  tiers?: { key: string; unlock_points: number; min_points?: number; max_points?: number }[];
  regions?: { value: string; label: string }[];
  reward_statuses?: { value: string; label: string }[];
  voucher_statuses?: { value: string; label: string }[];
  report_periods?: { value: string; label: string }[];
}

export function toOptions(dto: OptionsDto, fallback: AdminOptions): AdminOptions {
  return {
    tiers: dto.tiers?.length ? dto.tiers.map((t) => ({ key: toTier(t.key), unlockPoints: t.unlock_points, minPoints: t.min_points, maxPoints: t.max_points })) : fallback.tiers,
    regions: dto.regions?.length ? dto.regions.map((r) => ({ value: toRegions([r.value])[0] as Region, label: r.label })) : fallback.regions,
    rewardStatuses: dto.reward_statuses?.length ? dto.reward_statuses : fallback.rewardStatuses,
    voucherStatuses: dto.voucher_statuses?.length ? dto.voucher_statuses : fallback.voucherStatuses,
    reportPeriods: dto.report_periods?.length ? dto.report_periods : fallback.reportPeriods,
  };
}

export function toAudit(dto: {
  id: string;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}): AuditEntry {
  return {
    id: dto.id,
    actorEmail: dto.actor_email,
    action: dto.action,
    entityType: dto.entity_type,
    entityId: dto.entity_id,
    metadata: dto.metadata ?? {},
    createdAt: dto.created_at,
  };
}

export function toPaged<D, T>(dto: PageDto<D>, map: (item: D) => T): Paged<T> {
  return { items: (dto.items ?? []).map(map), total: dto.total, page: dto.page, pageSize: dto.page_size };
}
