export interface PageDto<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface WalletDto {
  balance: number;
  total_earned: number;
  total_spent: number;
  coin_name: string;
  loot_threshold: number;
  loot_value_inr: number;
  loot_progress: number;
  valid_till: string;
}

export interface EntryDto {
  id: string;
  kind: "credit" | "debit";
  amount: number;
  reason: "code_redeemed" | "reward_claim" | "loot_claim";
  title: string;
  reference: string;
  balance_after: number;
  created_at: string;
}

export interface PartnerDto {
  id: string;
  slug: string;
  name: string;
  logo_url: string;
  brand_color: string;
}

export interface RewardDto {
  id: string;
  partner: PartnerDto;
  /** Regions the reward is offered in; the backend already filters by the caller's region. */
  regions?: string[];
  name: string;
  tier: "treat" | "bite" | "feast" | "loot";
  offer_text: string;
  subtitle: string;
  minimum_order: string;
  valid_till: string;
  face_value_inr: number;
  coupons_per_claim: number;
  coin_cost: number;
  terms: string;
  eligible: boolean;
  reason?: string;
  coins_needed?: number;
  sold_out: boolean;
  low_stock: boolean;
  stock_left?: number;
}

export interface CatalogueDto {
  rewards: RewardDto[];
  balance: number;
  nearest_reward_needs: number;
}

export interface CouponDto {
  id: string;
  code: string;
  expires_at: string;
}

export interface ClaimDto {
  claim_id: string;
  reference: string;
  reward: RewardDto;
  coupons: CouponDto[];
  balance: number;
  replayed: boolean;
}

export interface WinDto {
  coupon_id: string;
  code: string;
  claim_id: string;
  reference: string;
  reward_id: string;
  partner_id: string;
  partner_slug: string;
  partner_name: string;
  reward_name: string;
  offer_text: string;
  subtitle: string;
  terms: string;
  tier: "treat" | "bite" | "feast" | "loot";
  face_value_inr: number;
  points_paid: number;
  issued_at: string;
  expires_at: string;
}

export interface RedeemDto {
  result: "valid" | "invalid" | "used" | "ineligible" | "limit" | "locked";
  /** Wrong tries left today; present on `invalid` and `locked`. */
  tries_left?: number;
  coins_earned: number;
  balance: number;
  loot_unlocked: boolean;
  replayed: boolean;
}
