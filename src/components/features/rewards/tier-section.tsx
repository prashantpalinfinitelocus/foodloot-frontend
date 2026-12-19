"use client";

import { useEffect, useId, useRef, useState } from "react";

import { ChevronUpIcon, TIER_ICONS } from "@/components/icons/rewards-icons";
import { Spinner } from "@/components/ui/spinner";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { cn } from "@/lib/utils/cn";
import type { Catalogue, CatalogueCounts, Reward, RewardTier } from "@/types/rewards";

import { offersLabel } from "./catalogue-filters";
import { RewardCard } from "./reward-card";
import { tierLabel } from "./tier-pill";
import type { CatalogueSeed } from "./use-catalogue-list";

function glideToStart(list: HTMLElement) {
  if (list.scrollLeft === 0) return;
  if (typeof list.scrollTo === "function") list.scrollTo({ left: 0, behavior: "smooth" });
  else list.scrollLeft = 0;
}

/** Runs `done` once the list stops scrolling (or right away if it is already at the start). */
function whenScrollSettles(list: HTMLElement, done: () => void): () => void {
  if (list.scrollLeft === 0) {
    done();
    return () => {};
  }
  const finish = () => {
    window.clearTimeout(fallback);
    list.removeEventListener("scrollend", finish);
    done();
  };
  // Not every browser fires `scrollend`; a smooth scroll back is well under this.
  const fallback = window.setTimeout(finish, 600);
  list.addEventListener("scrollend", finish);
  return () => {
    window.clearTimeout(fallback);
    list.removeEventListener("scrollend", finish);
  };
}

/** How many offers fit on screen before "View all" is worth showing. */
const PREVIEW_COUNT = 2;

/** A tier's first page taken from the catalogue loaded with the page, when that is enough to show it. */
export function seedFromCatalogue(
  tier: RewardTier,
  catalogue: Catalogue,
  counts: CatalogueCounts | null,
): CatalogueSeed | null {
  const items = catalogue.rewards.filter((reward) => reward.tier === tier);
  const total = counts?.[tier] ?? (catalogue.hasMore ? null : items.length);
  if (total === null || (items.length === 0 && total > 0)) return null;
  return { items, total, hasMore: items.length < total };
}

export interface TierSectionProps {
  tier: RewardTier;
  items: Reward[];
  total: number;
  loading: boolean;
  expanded: boolean;
  onToggle: () => void;
  onViewAll: () => void;
  /** More pages to load; desktop shows the whole tier in a grid and loads them as the user scrolls. */
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  /** Changes whenever the catalogue's filters change; the carousel then returns to its first card. */
  resetKey?: string;
}

/**
 * One tier of the rewards catalogue. Mobile: an accordion row with a card carousel. From md up the
 * catalogue lays the sections out as Figma's desktop page (D-08): the rows become a 340px tier list on
 * the left (selected tier outlined) and the open tier's cards a 3-column grid on the right, swapped
 * with a 200ms dissolve. The parent grid places them (sections are `display: contents` there).
 */
export function TierSection({
  tier,
  items,
  total,
  loading,
  expanded,
  onToggle,
  onViewAll,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  resetKey,
}: TierSectionProps) {
  const panelId = useId();
  // Only a tier the user opens animates open; the one already open when the screen arrives just shows, so the
  // rows below don't slide down right after the screen transition.
  const [animateOpen, setAnimateOpen] = useState(false);
  const endRef = useInfiniteScroll({
    onReachEnd: () => onLoadMore?.(),
    enabled: expanded && hasMore && !loading && !loadingMore && Boolean(onLoadMore),
    resetKey: items.length,
  });
  const Icon = TIER_ICONS[tier];
  const listRef = useRef<HTMLUListElement>(null);
  const resetPending = useRef(false);

  // New filters glide the carousel back to its first card. Scroll snapping is paused until the new
  // results have landed and the glide is done; otherwise the browser re-snaps to the card that was
  // showing before (wherever it moved in the new list) and the strip jerks back and forth.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    resetPending.current = true;
    list.style.scrollSnapType = "none";
    glideToStart(list);
  }, [resetKey]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || !resetPending.current || loading) return;
    resetPending.current = false;
    glideToStart(list);
    const restoreSnap = () => {
      list.style.scrollSnapType = "";
    };
    const cancel = whenScrollSettles(list, restoreSnap);
    return () => {
      cancel();
      restoreSnap();
    };
  }, [items, loading]);

  return (
    <section className="border-b border-[#e6e6e6] py-2 short:py-2 xshort:py-1.5 md:contents">
      <h2 className="md:col-start-1">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => {
            setAnimateOpen(true);
            onToggle();
          }}
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
            "md:h-[72px] md:gap-2.5 md:rounded-[14px] md:border-[1.5px] md:pr-4 md:pl-5 md:transition-colors md:duration-200",
            expanded ? "md:border-ink md:bg-white" : "md:border-transparent md:bg-[#f5f5f5] md:hover:border-line",
          )}
        >
          <span className="flex items-center gap-1 text-brand md:gap-[5px]">
            <Icon className="md:h-[25px] md:w-[30px]" />
            <span className="text-base leading-[1.4] font-bold text-ink">{tierLabel(tier)}</span>
          </span>
          <span className="text-xs leading-[18px] text-muted md:text-sm md:leading-[21px]">{offersLabel(total)}</span>
          <span aria-hidden="true" className="ml-auto grid size-8 place-items-center rounded-full bg-[#f4f4f4] text-ink md:hidden">
            <ChevronUpIcon className={cn("transition-transform", !expanded && "rotate-180")} />
          </span>
        </button>
      </h2>

      <div
        id={panelId}
        hidden={!expanded}
        className={cn("grid md:col-start-2 md:row-[1/-1] md:block", animateOpen && "animate-accordion-tier md:animate-dissolve-tab")}
      >
        {/* min-w-0: a grid item is otherwise as wide as its content, and the carousel would widen the page. */}
        <div className="min-h-0 min-w-0 overflow-y-clip md:overflow-visible">
        {expanded &&
          (items.length === 0 && loading ? (
            <div className="flex h-[196px] items-center justify-center">
              <Spinner label={`Loading ${tierLabel(tier)} rewards`} />
            </div>
          ) : (
            <>
              <ul
                ref={listRef}
                aria-busy={loading}
                aria-label={`${tierLabel(tier)} rewards`}
                className={cn(
                  // pt-1: room for the card's hover lift (a sideways scroller clips top and bottom too).
                  "no-scrollbar -mx-5 mt-2 pt-1 short:mt-1 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 transition-opacity sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:px-0",
                  "md:mx-0 md:mt-0 md:pt-0 md:grid md:snap-none md:grid-cols-2 md:gap-5 dwide:grid-cols-3 md:overflow-visible md:px-0",
                  loading && "opacity-60",
                )}
              >
                {items.map((reward) => (
                  <li key={reward.id} className="w-[140px] shrink-0 snap-start sm:w-[170px] md:w-auto">
                    <RewardCard reward={reward} size="compact" />
                  </li>
                ))}
              </ul>
              <div ref={endRef} aria-hidden="true" className="hidden md:block" />
              {loadingMore && (
                <div className="mt-6 hidden justify-center md:flex">
                  <Spinner label={`Loading more ${tierLabel(tier)} rewards`} />
                </div>
              )}
              {total > PREVIEW_COUNT && (
                <p className="mt-3 text-center text-xs leading-[1.4] short:mt-1.5 md:hidden">
                  <button
                    type="button"
                    onClick={onViewAll}
                    className="text-xs leading-[1.4] font-bold text-brand underline underline-offset-2 hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    View all {total}
                    <span className="sr-only"> {tierLabel(tier)} rewards</span>
                  </button>
                </p>
              )}
            </>
          ))}
        </div>
      </div>
    </section>
  );
}
