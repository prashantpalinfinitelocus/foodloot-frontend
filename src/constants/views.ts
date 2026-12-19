import { CAMPAIGN } from "./campaign";

export type AppView =
  | "home"
  | "enterCode"
  | "howToParticipate"
  | "whereIsMyCode"
  | "wallet"
  | "rewards"
  | "myWins"
  | "rewardsTier"
  | "rewardDetail"
  | "claim"
  | "winDetail"
  | "loot"
  | "lootClaimed"
  | "profile"
  | "help"
  | "faqs"
  | "campaignEnded"
  | "notFound";

export interface ViewConfig {
  docTitle: string;
  header: "menu" | "back" | "overlay" | "light" | "none";
  title?: string;
  subtitle?: string;
  flushHeader?: boolean;
  joinedHeader?: boolean;
  wallet?: boolean;
  bottomNav?: boolean;
  navTab?: "home" | "enterCode" | "rewards";
  /**
   * Desktop (md and up) chrome, from the Figma "desktop" page. Every signed-in screen there has the full header
   * (menu, logo, wallet chip), the floating nav and the footer, whatever its mobile header is. `minimal` is the
   * logo-only header with no floating nav (Campaign ended).
   */
  desktopChrome?: "full" | "minimal";
}

export const VIEWS: Record<AppView, ViewConfig> = {
  home: { docTitle: "Home", header: "menu", flushHeader: true, navTab: "home" },
  enterCode: { docTitle: "Enter unique code", header: "back", navTab: "enterCode" },
  howToParticipate: {
    docTitle: "How to participate",
    header: "back",
    title: "How to participate",
    subtitle: `${CAMPAIGN.name}, in four steps.`,
    bottomNav: false,
  },
  whereIsMyCode: { docTitle: "Where's my code?", header: "back", navTab: "enterCode" },
  wallet: { docTitle: "My wallet", header: "back", joinedHeader: true, wallet: false, bottomNav: false },
  rewards: { docTitle: "Rewards", header: "menu", joinedHeader: true, navTab: "rewards" },
  myWins: { docTitle: "My wins", header: "menu", joinedHeader: true, navTab: "rewards" },
  rewardsTier: { docTitle: "Rewards", header: "back", joinedHeader: true, navTab: "rewards" },
  rewardDetail: { docTitle: "Reward", header: "overlay", bottomNav: false, navTab: "rewards" },
  claim: { docTitle: "Your reward", header: "none", bottomNav: false, navTab: "rewards" },
  winDetail: { docTitle: "Your reward", header: "back", joinedHeader: true, wallet: false, bottomNav: false, navTab: "rewards" },
  loot: { docTitle: "The Loot", header: "overlay", bottomNav: false },
  lootClaimed: { docTitle: "Loot claimed", header: "none", bottomNav: false },
  profile: { docTitle: "My profile", header: "light", wallet: false, bottomNav: false },
  campaignEnded: { docTitle: "That's a wrap", header: "none", wallet: false, bottomNav: false, desktopChrome: "minimal" },
  help: { docTitle: "Need help?", header: "light", wallet: false, bottomNav: false },
  // An address that isn't a page: the app's own header, menu and nav stay, so the way on is always at hand.
  notFound: { docTitle: "Page not found", header: "menu" },
  faqs: {
    docTitle: "FAQs",
    header: "back",
    title: "FAQs",
    subtitle: "Quick answers to what people ask most.",
    bottomNav: false,
  },
};
