import { AppDataProvider } from "@/components/common/app-data";
import { AppViewProvider } from "@/components/common/app-view";
import { AppHeader } from "@/components/common/layout/app-header";
import { BottomNav } from "@/components/common/layout/bottom-nav";
import { LegalFooter } from "@/components/common/legal-footer";
import { EndExpiredSession } from "@/components/features/auth/end-expired-session";
import { SessionExpiredScreen } from "@/components/features/auth/session-expired-screen";
import { BuyNow } from "@/components/features/buy-now/buy-now";
import { LazyAppScreens } from "@/components/features/lazy-app-screens";
import { isApiError } from "@/lib/api/server-api";
import { isCampaignOver } from "@/lib/utils/campaign";
import { getCampaign } from "@/services/campaign.service";
import { getCampaignConfig } from "@/services/config.service";
import { getFaqs } from "@/services/content.service";
import { getPartners } from "@/services/partners.service";
import { getCurrentUser } from "@/services/profile.service";
import {
  getAllWins,
  getCatalogue,
  getCatalogueCounts,
  getHomePartners,
  getLoot,
  getWins,
  lootClaimFromWins,
} from "@/services/rewards.service";
import { getWallet } from "@/services/wallet.service";

function optional<T>(call: Promise<T>, fallback: T): Promise<T> {
  return call.catch((error: unknown) => {
    if (isApiError(error) && error.isUnauthorized) throw error;
    return fallback;
  });
}

async function loadAppData() {
  try {
    const [user, wallet, catalogue, winsPage, lootStatus, campaign, partners, homePartners, tierCounts, faqs, config] = await Promise.all([
      getCurrentUser(),
      getWallet(),
      getCatalogue(),
      getWins(),
      getLoot(),
      getCampaign(),
      getPartners(),
      optional(getHomePartners(), []),
      optional(getCatalogueCounts(), null),
      optional(getFaqs(), []),
      optional(getCampaignConfig(), null),
    ]);
    const loot = {
      ...lootStatus,
      threshold: campaign.lootPoints || lootStatus.threshold,
      valueInr: campaign.lootAmountInr || lootStatus.valueInr,
    };
    const lootClaim = loot.alreadyClaimed ? lootClaimFromWins(loot, await getAllWins()) : null;
    const brands = homePartners.map((brand) => {
      const partner = partners.find((item) => item.id === brand.id);
      // The backend logo wins (it is what the admin set); the content-list artwork is the fallback for the known partners.
      const logo = brand.logoUrl ? { src: brand.logoUrl, width: 110, height: 110 } : (partner?.logo ?? null);
      return { ...brand, name: partner?.name || brand.name, logo, logoRemote: Boolean(brand.logoUrl), brandColor: brand.brandColor || partner?.brandColor || undefined };
    });
    return { user, wallet, catalogue, winsPage, loot, campaign, partners, homePartners: brands, tierCounts, lootClaim, faqs, config };
  } catch (error) {
    if (isApiError(error) && error.isUnauthorized) return null;
    throw error;
  }
}

export async function SignedInApp() {
  const data = await loadAppData();
  if (!data) {
    return (
      <>
        <SessionExpiredScreen />
        <EndExpiredSession />
      </>
    );
  }
  const { user, wallet, catalogue, winsPage, loot, campaign, partners, homePartners, tierCounts, lootClaim, faqs, config } = data;

  return (
    <AppDataProvider
      initial={{
        user,
        balance: wallet.balance,
        transactions: wallet.transactions,
        rewards: catalogue.rewards,
        catalogue,
        catalogueCounts: tierCounts ? { all: catalogue.total, ...tierCounts } : null,
        wins: winsPage.wins,
        winsPage: winsPage.page,
        winsTotal: winsPage.total,
        winsHasMore: winsPage.hasMore,
        loot,
        lootClaim,
        homePartners,
        campaign,
        config,
        partners,
        faqs,
      }}
    >
      {/* Each screen is a page. Once the campaign is over, the app opens on its end (as before), then Home is reachable. */}
      <AppViewProvider openingView={isCampaignOver(campaign.validTill) ? "campaignEnded" : undefined}>
        <div className="relative flex min-h-dvh flex-col bg-white">
          <AppHeader />
          <div className="flex flex-1 flex-col">
            <LazyAppScreens />
          </div>
          <BottomNav />
          <BuyNow />
          <LegalFooter variant="desktop" className="sticky bottom-0 z-40 hidden md:flex" />
        </div>
      </AppViewProvider>
    </AppDataProvider>
  );
}
