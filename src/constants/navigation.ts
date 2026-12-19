import type { AppView } from "./views";

export interface NavItem {
  label: string;
  view: AppView;
}

export const TAB_ITEMS = {
  home: { label: "Home", view: "home" },
  enterCode: { label: "Enter unique code", view: "enterCode" },
  rewards: { label: "Rewards", view: "rewards" },
} as const satisfies Record<string, NavItem>;

export const HEADER_NAV: readonly NavItem[] = [
  { label: "Home", view: "home" },
  { label: "Enter code", view: "enterCode" },
  { label: "Rewards", view: "rewards" },
  { label: "How to participate", view: "howToParticipate" },
];

export const MENU_ITEMS: readonly NavItem[] = [
  { label: "Home", view: "home" },
  { label: "Rewards", view: "rewards" },
  { label: "My wallet", view: "wallet" },
  { label: "My profile", view: "profile" },
  { label: "How to participate", view: "howToParticipate" },
  { label: "Need help?", view: "help" },
];
