"use client";

import { useAppData } from "@/components/common/app-data";
import { ViewButton } from "@/components/common/app-view";
import { EmptyState } from "@/components/common/empty-state";
import { StateGiftIcon } from "@/components/icons/rewards-icons";
import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { cn } from "@/lib/utils/cn";

import { LootWinCard, WinCard } from "./reward-card";
import { winCardCount, winCards } from "./win-cards";

export function MyWins() {
  const { wins, winsTotal, winsHasMore, winsLoading, loadMoreWins, lootClaim } = useAppData();
  const count = winCardCount(winsTotal, lootClaim);
  const endRef = useInfiniteScroll({
    onReachEnd: () => void loadMoreWins(),
    enabled: winsHasMore && !winsLoading,
    resetKey: wins.length,
  });

  if (wins.length === 0) {
    return (
      <EmptyState
        className={cn(
          // Phone (Figma 12c): the button spans the page's 20px margins (353px on a 393px screen). The gap above is
          // Figma's at its frame height (70px at 731, 77px at 900 on desktop) and moves by half of any extra or missing
          // height, so the block stays centred on taller screens and clears the nav on shorter phones. Desktop never
          // goes under Figma's 77px: a short window scrolls instead.
          "px-0 pt-[max(32px,calc(70px+(100dvh-731px)/2))] md:pt-[max(77px,calc(77px+(100dvh-900px)/2))]",
          // Desktop (Figma D-12c): a 120px icon disc, 24px title on two lines 25px under it, the line 8px under that
          // and a 353×60 button 30px below.
          "[&>h2]:max-w-[200px] md:[&>h2]:mt-[25px] md:[&>h2]:max-w-[240px] md:[&>h2]:text-2xl md:[&>h2]:leading-[1.2]",
          "md:[&>p]:mt-2 md:[&>span:first-child]:size-[120px] md:[&>span:first-child>svg]:size-[70px]",
          "max-sm:[&>div:last-child]:max-w-none md:[&>div:last-child]:mt-[30px] md:[&>div:last-child]:max-w-[353px]",
        )}
        icon={<StateGiftIcon />}
        title="Nothing here just yet"
        description="Claim a reward to add to your wins"
        action={
          <ViewButton view="rewards" cta="browse_rewards" className={buttonVariants({ size: "lg", fullWidth: true, className: "h-15 pt-1 tracking-[0.02em]" })}>
            Browse rewards
          </ViewButton>
        }
      />
    );
  }

  return (
    <section aria-labelledby="wins-heading">
      <h2 id="wins-heading" className="text-base leading-[1.4] font-semibold tracking-[0.06em] text-muted uppercase">
        {count} {count === 1 ? "Reward" : "Rewards"}
      </h2>
      {/*
        Desktop (Figma D-12): four 233px cards, 20px apart, from the left of the 1120px column. Narrower windows
        keep the cards near that size with fewer, fluid columns; wide phones get three columns, not two huge cards.
      */}
      <ul className="mt-5 grid grid-cols-2 gap-x-[13px] gap-y-4 min-[540px]:grid-cols-3 sm:gap-4 md:mt-7 md:max-w-[739px] md:grid-cols-3 md:gap-5 lg:max-w-[992px] lg:grid-cols-4">
        {winCards(wins, lootClaim).map((card) => (
          <li key={card.kind === "loot" ? "loot" : card.win.id}>
            {card.kind === "loot" ? <LootWinCard loot={card.loot} /> : <WinCard win={card.win} />}
          </li>
        ))}
      </ul>
      <div ref={endRef} aria-hidden="true" />
      {winsLoading && (
        <div className="mt-6 flex justify-center">
          <Spinner label="Loading more wins" />
        </div>
      )}
    </section>
  );
}
