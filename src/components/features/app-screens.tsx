"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { AppAnalytics } from "@/components/common/analytics/app-analytics";
import { useAppData } from "@/components/common/app-data";
import { screenKey, useAppView } from "@/components/common/app-view";
import { EnterCodeScreen } from "@/components/features/code/enter-code-screen";
import { WhereIsMyCode } from "@/components/features/code/where-is-my-code";
import { HomeScreen } from "@/components/features/home/home-screen";
import { LootClaimedScreen } from "@/components/features/loot/loot-claimed-screen";
import { LootScreen } from "@/components/features/loot/loot-screen";
import { ProfileScreen } from "@/components/features/profile/profile-screen";
import { CampaignEndedScreen } from "@/components/features/campaign/campaign-ended-screen";
import { FaqsScreen } from "@/components/features/support/faqs-screen";
import { HelpScreen } from "@/components/features/support/help-screen";
import { NotFoundScreen } from "@/components/features/not-found/not-found-screen";
import { HowToParticipate } from "@/components/features/participate/how-to-participate";
import { ClaimScreen } from "@/components/features/rewards/claim-screen";
import { RewardDetail } from "@/components/features/rewards/reward-detail";
import { RewardsHub } from "@/components/features/rewards/rewards-hub";
import { RewardsTierScreen } from "@/components/features/rewards/rewards-tier-screen";
import { WinDetail } from "@/components/features/rewards/win-detail";
import { WalletScreen } from "@/components/features/wallet/wallet-screen";
import { siteConfig } from "@/config/site";
import { useSettleAfterKeyboard } from "@/hooks/use-settle-after-keyboard";
import { cn } from "@/lib/utils/cn";
import { VIEWS, type AppView } from "@/constants/views";

export function AppScreens() {
  const { view, id } = useAppView();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  // Every screen with a field: Rewards search, Enter unique code, Profile.
  useSettleAfterKeyboard(true, "page");

  // Before any effect that reports the screen: analytics reads the title of the page from here.
  useLayoutEffect(() => {
    document.title = `${VIEWS[view].docTitle} | ${siteConfig.name}`;
  }, [view]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [view, id]);

  return (
    <>
      {/* First, so the user and the screen are known before a screen reports anything of its own. */}
      <AppAnalytics />
      <main ref={mainRef} tabIndex={-1} className="flex flex-1 flex-col overflow-x-clip outline-none">
        <ScreenFrame
          key={view === "rewards" || view === "myWins" ? "rewards-hub" : screenKey(view, id)}
          screen={screenKey(view, id)}
        >
          <Screen view={view} id={id} />
        </ScreenFrame>
      </main>
    </>
  );
}

const ENTRY_ANIMATION = { push: "animate-screen-push", dissolve: "animate-dissolve-tab" } as const;

/** One screen, coming in the way it was opened (the prototype's Push or Dissolve) when it was opened with one. */
function ScreenFrame({ screen, children }: { screen: string; children: ReactNode }) {
  const { entryFor } = useAppView();
  // Read once, when the screen mounts: a later re-render must not restart the animation.
  const [transition] = useState(() => entryFor(screen));
  return (
    <div
      data-entry={transition}
      className={cn("flex flex-1 flex-col", transition && ENTRY_ANIMATION[transition])}
    >
      {children}
    </div>
  );
}

/** A partner id from the address, kept only when it is one of the campaign's partners (else the screen ignores it). */
function useKnownPartner(id: string | undefined): string | undefined {
  const { partners, homePartners, loot } = useAppData();
  if (!id) return undefined;
  const known =
    partners.some((partner) => partner.id === id) ||
    homePartners.some((brand) => brand.id === id) ||
    loot.options.some((option) => option.partnerId === id);
  return known ? id : undefined;
}

function Screen({ view, id }: { view: AppView; id: string | undefined }) {
  const partner = useKnownPartner(id);
  switch (view) {
    case "enterCode":
      return <EnterCodeScreen />;
    case "howToParticipate":
      return <HowToParticipate />;
    case "whereIsMyCode":
      return <WhereIsMyCode />;
    case "wallet":
      return <WalletScreen />;
    case "rewards":
      return <RewardsHub tab="rewards" partner={partner} />;
    case "myWins":
      return <RewardsHub tab="myWins" />;
    case "rewardsTier":
      return <RewardsTierScreen viewId={id} />;
    case "rewardDetail":
      return <RewardDetail rewardId={id} />;
    case "claim":
      return <ClaimScreen winId={id} />;
    case "winDetail":
      return <WinDetail winId={id} />;
    case "loot":
      return <LootScreen initialPartner={partner} />;
    case "lootClaimed":
      return <LootClaimedScreen />;
    case "profile":
      return <ProfileScreen />;
    case "help":
      return <HelpScreen />;
    case "faqs":
      return <FaqsScreen />;
    case "campaignEnded":
      return <CampaignEndedScreen />;
    case "notFound":
      return <NotFoundScreen />;
    case "home":
    default:
      return <HomeScreen notice={id} />;
  }
}
