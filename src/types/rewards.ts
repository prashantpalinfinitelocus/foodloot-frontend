import type { PartnerId } from "@/constants/partners";

export type { PartnerId };

export type RewardTier = "treat" | "bite" | "feast" | "loot";

/** Partner details the backend sends with a reward or win; they win over the local fallbacks. */
export interface PartnerInfo {
  name: string;
  logo?: string;
  brandColor?: string;
  /** Where "Order on <partner>" opens (backend `order_url`, https). */
  orderUrl?: string;
}

export type RewardStock = "available" | "few" | "soldOut";

export interface Reward {
  id: string;
  partnerId: PartnerId;
  partnerRef?: string;
  partnerInfo?: PartnerInfo;
  /** The card picture (backend `image_url`). */
  imageUrl?: string;
  tier: RewardTier;
  title: string;
  subtitle: string;
  value: number;
  points: number;
  minimumOrder: string;
  validTill: string;
  stock: RewardStock;
  unavailableLabel?: string;
  offerText?: string;
  terms?: string;
}

export interface Win {
  id: string;
  rewardId: string;
  partnerId: PartnerId;
  partnerInfo?: PartnerInfo;
  tier: RewardTier;
  title: string;
  subtitle: string;
  terms?: string;
  code: string;
  ref: string;
  pointsPaid: number;
  validFrom: string;
  validTill: string;
}

export interface LootClaim {
  partnerId: PartnerId;
  total: number;
  rewards: Win[];
  validTill: string;
}

export type ClaimErrorCode =
  | "SOLD_OUT"
  | "NOT_ENOUGH_POINTS"
  | "ALREADY_CLAIMED"
  | "LIMIT_REACHED"
  | "UNAVAILABLE"
  | "CAMPAIGN_ENDED"
  | "SESSION_EXPIRED"
  | "SERVICE_ERROR";

export interface PartnerDto {
  id: string;
  slug?: string;
  name?: string;
  logo_url?: string;
  brand_color?: string;
  order_url?: string;
}

export type RewardReasonDto =
  | "not_started"
  | "ended"
  | "paused"
  | "sold_out"
  | "limit_reached"
  | "need_more_coins"
  | "loot_claimed";

export interface RewardDto {
  id: string;
  name?: string;
  subtitle?: string;
  offer_text?: string;
  terms?: string;
  image_url?: string;
  tier: RewardTier;
  coin_cost?: number;
  coins_needed?: number;
  coupons_per_claim?: number;
  face_value_inr?: number;
  minimum_order?: string;
  valid_till?: string;
  eligible?: boolean;
  reason?: RewardReasonDto;
  sold_out?: boolean;
  low_stock?: boolean;
  stock_left?: number;
  partner?: PartnerDto;
}

export interface CatalogueDto {
  balance?: number;
  nearest_reward_needs?: number;
  rewards?: RewardDto[];
  page?: number;
  page_size?: number;
  total?: number;
}

export interface PartnerOffersDto {
  partner?: PartnerDto;
  offer_count?: number;
  claimable_count?: number;
  offers?: RewardDto[];
}

export interface WinsPageDto {
  items?: WinDto[];
  page?: number;
  page_size?: number;
  total?: number;
}

export interface CouponDto {
  id: string;
  code: string;
  expires_at?: string;
}

export interface ClaimDto {
  claim_id?: string;
  reference?: string;
  balance?: number;
  replayed?: boolean;
  coupons?: CouponDto[];
  reward?: RewardDto;
}

export interface WinDto {
  coupon_id: string;
  claim_id?: string;
  reward_id?: string;
  reward_name?: string;
  subtitle?: string;
  offer_text?: string;
  terms?: string;
  tier?: string;
  code: string;
  reference?: string;
  points_paid?: number;
  face_value_inr?: number;
  issued_at?: string;
  expires_at?: string;
  partner_id?: string;
  partner_slug?: string;
  partner_name?: string;
  partner_logo?: string;
  partner_order_url?: string;
}

export interface LootDto {
  already_claimed?: boolean;
  balance?: number;
  options?: RewardDto[];
  progress?: number;
  threshold?: number;
  unlocked?: boolean;
  value_inr?: number;
}

/** One partner's Loot, as the backend offers it (GET /loot options). */
export interface LootOption {
  partnerId: PartnerId;
  partnerInfo?: PartnerInfo;
  /** The Loot reward's own card picture. */
  imageUrl?: string;
  /** Coupons the claim gives and the value of each, in rupees. */
  count: number;
  faceValueInr: number;
  validTill: string;
}

export interface LootStatus {
  unlocked: boolean;
  alreadyClaimed: boolean;
  threshold: number;
  valueInr: number;
  partners: PartnerId[];
  /** What each offered partner gives. Empty when the backend lists none; the screens then fall back to the campaign defaults. */
  options: LootOption[];
}

export interface LootClaimOutcome {
  loot: LootClaim;
  balance: number;
}

export interface Catalogue {
  rewards: Reward[];
  balance: number;
  page: number;
  total: number;
  hasMore: boolean;
}

export type CatalogueCounts = Record<"all" | RewardTier, number>;

export interface WinsPage {
  wins: Win[];
  page: number;
  total: number;
  hasMore: boolean;
}

export interface ClaimOutcome {
  wins: Win[];
  balance: number;
}
