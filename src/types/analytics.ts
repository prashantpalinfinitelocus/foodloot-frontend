import type { RewardTier } from "./rewards";

/**
 * Every custom event of the GA4 tracking sheet ("Food_Loot_2027_GA4_Events"), with exactly its names and parameters.
 * `campaign_id` and `device_type` are on all of them and added by `trackEvent`. A parameter is optional here only
 * where the app can't always know it; it is then left out rather than guessed.
 *
 * Not here, because the browser doesn't send them: `session_start`, `first_visit` and `page_view` (collected by GA4
 * itself) and `notification_sent` (the backend sends it, through the Measurement Protocol). `in_site_banner_click` is
 * missing too: the app has no banner that can be tapped. Add it here with the first one.
 *
 * Never add the mobile number, name, OTP, unique code or voucher code to any of these.
 */
export interface AnalyticsEvents {
  landing: UtmParams & { entry_source: "pack_qr" | "other_media" | "direct" };

  login_popup_viewed: { source_screen: string | undefined };
  otp_requested: { is_resend: boolean };
  otp_request_failed: { failure_reason: "invalid_number" | "too_many_requests" | "service_error" };
  otp_verified: { user_type: UserType; login_method: "otp" };
  otp_failed: { failure_reason: "wrong" | "expired" | "too_many_attempts" };
  sign_up_start: NoParams;
  sign_up_completed: { consent_given: true };
  login_animation_skipped: NoParams;

  home_view: { home_state: "new_user" | "has_points" | "loot_unlocked"; points_balance: number };
  cta_click: { cta_name: string; source_screen: string | undefined; partner_name?: string };

  buy_now_click: { source_screen: string | undefined; is_logged_in: boolean };
  buy_now_store_click: { store: string; source_screen: string | undefined; outbound_url: string };
  buy_now_closed: { source_screen: string | undefined };

  code_entry_view: { entry_point?: CodeEntryPoint };
  where_is_my_code_view: NoParams;
  code_submit: { codes_submitted_today?: number; points_balance: number };
  code_validation_result: { result: CodeResult; tries_left?: number; valid_codes_today?: number };
  points_credited: { points_added: number; points_balance: number; code_number: number };

  tier_unlocked: { tier: RewardTier; points_balance: number };
  bumper_progress: { bottles_count: number; points_balance: number; points_spent: number; lifetime_points: number };
  bumper_unlocked: { bottles_count: number; points_balance: number };

  reward_catalogue_view: { view: "accordion" | "treat" | "bite" | "feast"; user_region?: string };
  reward_search: { search_term: string; results_count: number };
  eligible_filter_used: { results_count: number };
  reward_sort: { sort_option: string };
  reward_detail_view: RewardParams & { reward_name: string; points_cost: number; is_eligible: boolean };
  reward_claim_started: RewardParams & { points_cost: number };
  reward_redeemed: RewardParams & { reward_name: string; points_spent: number; user_region?: string };
  reward_claim_failed: { reward_id: string; partner_name: string; failure_reason: ClaimFailure };
  redeem_now_click: RewardParams & { points_balance: number; source_screen: VoucherScreen };
  copy_code_click: { reward_id: string; partner_name: string; source_screen: VoucherScreen };

  loot_page_view: { entry_source?: "home" | "rewards"; loot_status: "locked" | "unlocked"; partner_name?: string };
  bumper_claim_result: {
    result: "success" | "failed";
    partner_name: string;
    voucher_count?: number;
    points_spent?: number;
    failure_reason?: ClaimFailure;
  };
  my_wins_view: { active_rewards_count: number };
  wallet_view: { tab: "progress" | "claimed"; points_balance: number; current_tier?: RewardTier };

  notification_prompt_view: NoParams;
  notification_opt_in_click: NoParams;
  notification_opt_in_result: { result: "allowed" | "blocked" | "dismissed" };
  notification_open: UtmParams & { step_id: string | undefined };

  support_click: { support_action: "open" | "copy_number" | "copy_email" | "contact_us" };
  faq_expand: { faq_id: string };

  winr_section_open: { questions_answered_before: number };
  winr_question_answered: { question_id: WinrQuestionId; answer_value: string };
  winr_completed: { questions_answered: number };

  menu_click: { menu_item: string };
  session_expired_view: { source_screen: string | undefined };
  campaign_ended_view: NoParams;
}

export type AnalyticsEventName = keyof AnalyticsEvents;

type NoParams = Record<never, never>;

export type UserType = "new" | "returning";

export type CodeEntryPoint = "centre_button" | "how_to_participate" | "eligible_empty" | "wallet";

export type CodeResult = "valid" | "invalid" | "used" | "locked" | "daily_limit" | "error" | "confirming";

/** `not_in_region` is in the sheet, but the backend doesn't report it: such a claim arrives as `error`. */
export type ClaimFailure = "sold_out" | "not_enough_points" | "limit_reached" | "not_in_region" | "error";

export type VoucherScreen = "claim_success" | "reward_detail" | "loot_claimed";

export type WinrQuestionId = "q1_consideration" | "q2_frequency" | "q3_sentiment";

export interface UtmParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

interface RewardParams {
  reward_id: string;
  partner_name: string;
  tier: RewardTier;
}

/** The sheet's user properties. `user_state` needs the load balancer's location header, which the app doesn't get. */
export interface AnalyticsUserProperties {
  user_region?: string;
  user_type?: UserType;
  points_balance?: number;
  points_band?: "below_10k" | "10k_to_50k" | "above_50k";
  lifetime_points?: number;
  winr_consideration?: string;
  winr_frequency?: string;
  winr_sentiment?: string;
  push_opt_in?: "allowed" | "blocked" | "not_asked";
}
