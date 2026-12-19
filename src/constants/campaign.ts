import { LEGAL_ROUTES, PRIVACY_POLICY_URL } from "./legal/routes";
import type { AssetSource } from "./assets";
import type { PartnerId } from "./partners";
import type { RewardTier as RewardTierId } from "@/types/rewards";

export type ParticipateIcon = "bottle" | "code" | "coin" | "cloche";

export interface ParticipateStep {
  title: string;
  description: string;
  icon: ParticipateIcon;
}

export interface RewardTier {
  tier: RewardTierId;
  name: string;
}

export interface FeaturedBrand {
  id: PartnerId;
  partnerRef?: string;
  name: string;
  offerCount: number;
  logo: AssetSource | null;
  /** `logo` is a backend link (any https host), shown unoptimized. */
  logoRemote?: boolean;
  /** The partner brand colour, for the initial shown when there is no logo. */
  brandColor?: string;
  /** Logo link the backend sent with the home partner. */
  logoUrl?: string;
}

export const CAMPAIGN = {
  name: "Food Loot '27",

  steps: [
    {
      title: "Buy a Coca-Cola promo pack",
      description: "Peel the label to find your unique code.",
      icon: "bottle",
    },
    {
      title: "Enter the unique code",
      description: "Type it exactly as printed.",
      icon: "code",
    },
    {
      title: "Win Points",
      description: "Every code adds Points to your wallet.",
      icon: "coin",
    },
    {
      title: "Redeem food rewards",
      description: "from our quick service restaurants.",
      icon: "cloche",
    },
  ] satisfies readonly ParticipateStep[],

  rewardTiers: [
    { tier: "treat", name: "Treat" },
    { tier: "bite", name: "Bite" },
    { tier: "feast", name: "Feast" },
    { tier: "loot", name: "Loot" },
  ] satisfies readonly RewardTier[],

  lootGoal: {
    /** Fallback when the backend lists no Loot options: 3 x ₹3,333 = exactly ₹9,999. */
    rewardCount: 3,
    rewardValue: 3333,
    limit: "One Loot per person",
    tagline: "The top reward, from one partner you pick",
    lockedLabel: "Up for grabs",
    lockedCaption: "Collect Points to reach your goal",
    lockedFootnote: "could be yours",
    unlockedLabel: "It's yours",
    unlockedCaption: "Unlocked",
  },

  uniqueCode: {
    sample: "7KQ2 9XLM A4",
    dailyLimit: 2,
  },

  codeEntry: {
    heading: "Enter unique code",
    placeholder: "Enter the unique code",
    submit: "Submit",
    checking: "Checking",
    /** UI copy that overrides the server message for a few error codes. */
    errors: {
      INVALID: "That code isn't valid. Check it and try again.",
      DAILY_LIMIT: "You've used today's codes. You can enter codes again tomorrow.",
    },
    /** Shown when the answer never arrives as expected (a blocked or broken response), instead of the page failing.
     *  Figma E5's service-error copy: the code isn't at fault, so it doesn't ask the user to check it (QA B4-01). */
    unexpected: "We couldn't validate your code. Try again later.",
    guideHint: "Your code is behind the label of the pack. Peel it back to find it.",
    /** Figma E6. */
    confirming: "Still confirming. Don't re-enter it.",
    confirmingSlow: "This is taking longer than usual. We'll add your Points as soon as your code is confirmed.",
    tries: {
      /** Rejected tries allowed per day; E1 reads "4 of 5 tries left today". The 5th blocks entry for 24 hours. */
      perDay: 5,
      invalid: "That code isn’t valid.",
      /** E3: shown on the 5th rejected try and while locked, as in Figma. */
      noTriesLeft: "5 wrong tries. You can enter codes again tomorrow.",
      locked: "5 wrong tries. You can enter codes again tomorrow.",
      /** Warning shown before typing when one wrong try is left today. */
      lastTry: "Only 1 try left today. Check your code before you submit.",
    },
    dailyLimitSheet: {
      title: "Oops! You've hit today's limit",
      body: "You've used today's codes. Come back tomorrow with a new one. We love your enthusiasm!",
      action: "Got it",
    },
    popped: {
      title: "Enter unique code",
      added: "Points added",
      total: "You've got",
      unit: "Points",
    },
  },

  legal: {
    // Public pages of this site, so they work on every environment.
    termsUrl: LEGAL_ROUTES.terms,
    termsOfUseUrl: LEGAL_ROUTES.termsOfUse,
    privacyUrl: PRIVACY_POLICY_URL,
    trademarkNotice: "Carbonated water. Trademark owner: The Coca-Cola Company.",
  },
} as const;
