import type { ClaimFailure, CodeResult, WinrQuestionId, AnalyticsUserProperties } from "@/types/analytics";
import type { CodeErrorCode } from "@/types/code";
import type { ClaimErrorCode } from "@/types/rewards";

import type { AppView } from "./views";

export const ANALYTICS_CAMPAIGN_ID = "food_loot_2027";

/** What each screen is called in `source_screen`: the sheet's own screen names where it has one. */
export const ANALYTICS_SCREENS: Record<AppView, string> = {
  home: "home",
  enterCode: "enter_code",
  howToParticipate: "how_to_participate",
  whereIsMyCode: "where_is_my_code",
  wallet: "my_wallet",
  rewards: "rewards",
  myWins: "my_wins",
  rewardsTier: "rewards",
  rewardDetail: "offer_page",
  claim: "claim_success",
  winDetail: "reward_detail",
  loot: "loot",
  lootClaimed: "loot_claimed",
  profile: "my_profile",
  help: "need_help",
  faqs: "faq",
  campaignEnded: "campaign_ended",
  notFound: "not_found",
};

/**
 * The `utm_medium` a pack QR link carries, which tells a scan (`entry_source = pack_qr`) from other media.
 * TO CONFIRM with whoever sets up the Blinq links: the sheet doesn't say how they are tagged.
 */
export const PACK_QR_MEDIUM = "qr";

/** An ineligible code has no value of its own in the sheet; to the user it is a code that isn't valid. */
export const CODE_RESULTS: Record<CodeErrorCode, CodeResult> = {
  INVALID: "invalid",
  INELIGIBLE: "invalid",
  ALREADY_USED: "used",
  LOCKED: "locked",
  DAILY_LIMIT: "daily_limit",
  PENDING: "confirming",
  SERVICE_ERROR: "error",
  SESSION_EXPIRED: "error",
  NOT_ALLOWED: "error",
  CAMPAIGN_ENDED: "error",
};

export const CLAIM_FAILURES: Record<ClaimErrorCode, ClaimFailure> = {
  SOLD_OUT: "sold_out",
  NOT_ENOUGH_POINTS: "not_enough_points",
  LIMIT_REACHED: "limit_reached",
  ALREADY_CLAIMED: "limit_reached",
  UNAVAILABLE: "error",
  CAMPAIGN_ENDED: "error",
  SESSION_EXPIRED: "error",
  SERVICE_ERROR: "error",
};

/** The "Help us get to know you" questions, by the app's own question key. */
export const WINR_QUESTIONS: Record<string, { id: WinrQuestionId; property: keyof AnalyticsUserProperties }> = {
  consider_next_drink: { id: "q1_consideration", property: "winr_consideration" },
  consumption_frequency: { id: "q2_frequency", property: "winr_frequency" },
  feeling: { id: "q3_sentiment", property: "winr_sentiment" },
};

/** The sheet calls the last frequency answer `none`; the backend stores it as `never`. */
export const WINR_ANSWERS: Record<string, string> = { never: "none" };
