import type { AppView } from "./views";

export const ROUTES = {
  landing: "/",
  enterCode: "/enter-code",
  whereIsMyCode: "/where-is-my-code",
  howToParticipate: "/how-to-participate",
  wallet: "/wallet",
  rewards: "/rewards",
  rewardsTier: "/rewards/tier",
  rewardDetail: "/rewards/reward",
  claim: "/rewards/claim",
  myWins: "/my-wins",
  winDetail: "/my-wins/win",
  loot: "/loot",
  lootClaimed: "/loot/claimed",
  profile: "/profile",
  help: "/help",
  faqs: "/faqs",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

/** The page each signed-in screen lives at. The campaign-ended and not-found screens have none of their own. */
export const VIEW_ROUTES = {
  home: ROUTES.landing,
  enterCode: ROUTES.enterCode,
  whereIsMyCode: ROUTES.whereIsMyCode,
  howToParticipate: ROUTES.howToParticipate,
  wallet: ROUTES.wallet,
  rewards: ROUTES.rewards,
  rewardsTier: ROUTES.rewardsTier,
  rewardDetail: ROUTES.rewardDetail,
  claim: ROUTES.claim,
  myWins: ROUTES.myWins,
  winDetail: ROUTES.winDetail,
  loot: ROUTES.loot,
  lootClaimed: ROUTES.lootClaimed,
  profile: ROUTES.profile,
  help: ROUTES.help,
  faqs: ROUTES.faqs,
} as const satisfies Record<Exclude<AppView, "campaignEnded" | "notFound">, AppRoute>;

/** Pages only a signed-in user may open; anyone else is sent to the landing page. */
export const PROTECTED_ROUTES: readonly string[] = Object.values(VIEW_ROUTES).filter((path) => path !== ROUTES.landing);

/** The query parameter a screen's subject (a reward, a win, a tier…) is passed in. */
export const VIEW_ID_PARAM = "id";

/** The link to a screen, with its subject when it has one: `/rewards/reward?id=r1`. */
export function hrefForView(view: AppView, id?: string): string {
  const path = view === "campaignEnded" || view === "notFound" ? ROUTES.landing : VIEW_ROUTES[view];
  return id ? `${path}?${new URLSearchParams({ [VIEW_ID_PARAM]: id }).toString()}` : path;
}

/** The screen a page shows, or undefined for an address that isn't a signed-in screen. A trailing slash is ignored. */
export function viewForRoute(pathname: string): AppView | undefined {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const match = Object.entries(VIEW_ROUTES).find(([, route]) => route === path);
  return match?.[0] as AppView | undefined;
}
