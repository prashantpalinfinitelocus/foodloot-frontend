"use client";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { EmptyState } from "@/components/common/empty-state";
import { PageBackLink } from "@/components/common/layout/page-back-link";
import { StateGiftIcon } from "@/components/icons/rewards-icons";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Spinner } from "@/components/ui/spinner";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { trackCta } from "@/lib/analytics/visit";
import { cn } from "@/lib/utils/cn";

import { decodeTierView, hasFilters, offersLabel } from "./catalogue-filters";
import { RewardCard } from "./reward-card";
import { seedFromCatalogue } from "./tier-section";
import { tierLabel } from "./tier-pill";
import { useCatalogueList } from "./use-catalogue-list";

/** Every reward in one tier ("View all" from the rewards accordion), keeping the accordion's filters. */
export function RewardsTierScreen({ viewId }: { viewId: string | undefined }) {
  const parsed = decodeTierView(viewId);

  if (!parsed) {
    return (
      <EmptyState
        className="py-24"
        icon={<StateGiftIcon />}
        title="Rewards not found"
        action={<BrowseRewards />}
      />
    );
  }
  return <TierList tier={parsed.tier} filters={parsed.filters} />;
}

function TierList({ tier, filters }: NonNullable<ReturnType<typeof decodeTierView>>) {
  const { balance, catalogue, catalogueCounts } = useAppData();
  const list = useCatalogueList({
    query: { ...filters, tier },
    salt: filters.eligible ? `@${balance}` : "",
    seed: hasFilters(filters) ? null : seedFromCatalogue(tier, catalogue, catalogueCounts),
  });

  const endRef = useInfiniteScroll({
    onReachEnd: list.loadMore,
    enabled: list.hasMore && !list.loading && !list.loadingMore,
    resetKey: list.items.length,
  });

  const title = `${tierLabel(tier)} rewards`;

  return (
    <div className="flex flex-1 flex-col">
      <div className="rounded-b-[28px] bg-charcoal pb-5 text-white lg:rounded-b-[40px]">
        <Container>
          <h1 className="text-2xl leading-[1.2] font-bold tracking-[0.045em] uppercase">{title}</h1>
          <p className="mt-1 text-xs leading-[1.5] text-white/80 md:text-sm">{list.loading ? " " : offersLabel(list.total)}</p>
        </Container>
      </div>

      <Container className="flex-1 pt-5 pb-8">
        {/* Desktop hides the header's back button; the in-page link takes its place. */}
        <PageBackLink label="Rewards" fallback="rewards" className="mb-3" />
        {list.items.length > 0 ? (
          <ul
            aria-label={title}
            aria-busy={list.loading}
            className={cn(
              "grid grid-cols-2 gap-x-[13px] gap-y-4 transition-opacity sm:grid-cols-3 sm:gap-4 md:grid-cols-[repeat(auto-fill,minmax(233px,1fr))] md:gap-5",
              list.loading && "opacity-60",
            )}
          >
            {list.items.map((reward) => (
              <li key={reward.id}>
                <RewardCard reward={reward} />
              </li>
            ))}
          </ul>
        ) : list.loading ? (
          <div className="mt-12 flex justify-center">
            <Spinner label="Loading rewards" />
          </div>
        ) : (
          <EmptyState
            icon={<StateGiftIcon />}
            title="No rewards here"
            description="Try another tier, or check back soon."
            action={<BrowseRewards />}
          />
        )}
        <div ref={endRef} aria-hidden="true" />
        {list.loadingMore && (
          <div className="mt-6 flex justify-center">
            <Spinner label="Loading more rewards" />
          </div>
        )}
      </Container>
    </div>
  );
}

/** The way back to the catalogue from an empty page. */
function BrowseRewards() {
  const { open } = useAppView();
  return (
    <Button
      className="tracking-[0.02em]"
      onClick={() => {
        trackCta("browse_rewards");
        open("rewards");
      }}
    >
      Browse rewards
    </Button>
  );
}
