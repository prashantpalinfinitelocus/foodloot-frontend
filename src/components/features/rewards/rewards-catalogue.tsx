"use client";

import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from "react";

import { useAppData } from "@/components/common/app-data";
import { useAppView, ViewButton } from "@/components/common/app-view";
import { EmptyState } from "@/components/common/empty-state";
import { CheckIcon, CloseIcon, SearchIcon } from "@/components/icons";
import { SortArrowsIcon, StateGiftIcon, StateSearchIcon } from "@/components/icons/rewards-icons";
import { buttonVariants } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import type { CatalogueSort } from "@/constants/api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { trackEvent } from "@/lib/analytics/gtag";
import { setCodeEntryPoint, trackCta } from "@/lib/analytics/visit";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";
import type { PartnerId, RewardTier } from "@/types/rewards";

import { encodeTierView, hasFilters, SORT_OPTIONS, TIERS, type SharedFilters } from "./catalogue-filters";
import { seedFromCatalogue, TierSection } from "./tier-section";
import { useCatalogueList, type CatalogueList } from "./use-catalogue-list";

const SEARCH_DELAY_MS = 300;
/** A search counts once its results have stood this long, so a name typed slowly isn't counted letter by letter. */
export const SEARCH_TRACK_DELAY_MS = 1000;
/** Not a brand but a number, an email or a code typed into the wrong field: never sent to analytics. */
const looksPrivate = (term: string) => /@|\d{5,}|^(?=.*\d)[a-z\d]{10}$/i.test(term.replace(/[\s-]/g, ""));

/** ’ ʼ ‘ ` and ' are the same letter to a person typing, so every kind searches as the plain one. */
export const normaliseApostrophes = (text: string): string => text.replace(/[\u2018\u2019\u02BC\u02B9\u0060\u00B4]/g, "'");

/**
 * The sort sheet's Partner chips. Figma's sheet (08f / D-08f) has only the sort options, so they're hidden (the
 * partner filter comes from Home); flip this to bring them back.
 */
export const SHOW_SHEET_FILTERS = false;

/**
 * The "Only rewards I can claim" switch (Figma 08g "Eligible on" / "Nothing to chew on, yet!"): the PRD's eligible
 * filter, shown under the sort options as "Eligible" (QA B-08). Hidden: the sort sheet offers only the sort options;
 * flip this to bring it back.
 */
export const SHOW_ELIGIBLE_TOGGLE = false;

/** True when any optional filter control is switched on; the divider and panel render only then. */
export function hasOptionalFilters(flags: { sheet: boolean; eligible: boolean }): boolean {
  return flags.sheet || flags.eligible;
}

/** Shown as selected before the user picks one; the backend's own order is used until then. */
const DEFAULT_SORT: CatalogueSort = "value_asc";

/** The desktop layout (md, 768px): tiers become a list beside the grid instead of an accordion. */
const DESKTOP_QUERY = "(min-width: 768px)";
const isDesktop = () => typeof window.matchMedia === "function" && window.matchMedia(DESKTOP_QUERY).matches;


export interface RewardsCatalogueProps {
  initialPartner?: PartnerId;
}

export function RewardsCatalogue({ initialPartner }: RewardsCatalogueProps) {
  const { balance, homePartners, catalogue, catalogueCounts, partnerById } = useAppData();
  const { open, replace } = useAppView();
  const sortHeadingId = useId();

  const [query, setQuery] = useState("");
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [partner, setPartnerState] = useState<PartnerId | null>(initialPartner ?? null);
  const [sort, setSort] = useState<CatalogueSort | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  /** `undefined` until the user opens or closes a tier: the first tier with offers starts open. */
  const [openTier, setOpenTier] = useState<RewardTier | null | undefined>(undefined);

  const setPartner = (next: PartnerId | null) => {
    setPartnerState(next);
    replace("rewards", next ?? undefined);
  };

  const search = normaliseApostrophes(useDebouncedValue(query.trim(), SEARCH_DELAY_MS));
  const chosenPartner = partner ? homePartners.find((item) => item.id === partner) : undefined;
  const partnerRef = chosenPartner?.partnerRef;
  const partnerHasNone = partner !== null && !partnerRef;

  const filters = useMemo<SharedFilters>(
    () => ({ search: search || undefined, partnerId: partnerRef, eligible: eligibleOnly || undefined, sort: sort ?? undefined }),
    [search, partnerRef, eligibleOnly, sort],
  );
  const isBase = !partnerHasNone && !hasFilters(filters);
  const filtersKey = JSON.stringify(filters);
  const salt = eligibleOnly ? `@${balance}` : "";

  const listFor = (tier: RewardTier) => ({
    query: { ...filters, tier },
    salt,
    empty: partnerHasNone,
    seed: isBase ? seedFromCatalogue(tier, catalogue, catalogueCounts) : null,
  });
  const treat = useCatalogueList(listFor("treat"));
  const bite = useCatalogueList(listFor("bite"));
  const feast = useCatalogueList(listFor("feast"));
  const loot = useCatalogueList(listFor("loot"));
  const lists: Record<RewardTier, CatalogueList> = { treat, bite, feast, loot };

  const loading = TIERS.some((tier) => lists[tier].loading);
  const failed = TIERS.some((tier) => lists[tier].failed);
  const visibleTiers = TIERS.filter((tier) => lists[tier].total > 0 || (lists[tier].loading && lists[tier].items.length > 0));
  const total = TIERS.reduce((sum, tier) => sum + lists[tier].total, 0);
  const expanded = openTier === undefined ? visibleTiers[0] : openTier;

  const trackSearch = useEffectEvent(() => trackEvent("reward_search", { search_term: search, results_count: total }));
  useEffect(() => {
    if (!search || loading || looksPrivate(search)) return;
    const timer = window.setTimeout(trackSearch, SEARCH_TRACK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search, loading]);

  // The Eligible switch was turned on: counted when its results are in.
  const eligibleTurnedOn = useRef(false);
  const trackEligible = useEffectEvent(() => trackEvent("eligible_filter_used", { results_count: total }));
  useEffect(() => {
    if (!eligibleOnly || loading || !eligibleTurnedOn.current) return;
    eligibleTurnedOn.current = false;
    trackEligible();
  }, [eligibleOnly, loading]);

  /**
   * Mobile: the tier accordion (one open at a time, the open one closes again).
   * Desktop (Figma D-08 prototype): picking a tier selects it, the selected one stays put, and Loot
   * opens the Loot page.
   */
  const pickTier = (tier: RewardTier) => {
    if (isDesktop()) {
      if (tier === "loot") {
        haptic("tap");
        open("loot");
        return;
      }
      if (expanded === tier) return;
      haptic("tap");
      setOpenTier(tier);
      return;
    }
    haptic("tap");
    setOpenTier(expanded === tier ? null : tier);
  };

  const trimmed = query.trim();
  const filtersActive = eligibleOnly || partner !== null;

  return (
    <div className="flex flex-col">
      {/* md:z-auto: a flex item keeps its z-index even when static, and would paint over a hovered card's lifted top. */}
      <div className="sticky top-15 z-20 -mx-5 sm:top-20 bg-white px-5 pt-5 pb-4 short:pt-3 short:pb-3 shadow-[0_8px_12px_-10px_rgb(0_0_0/0.25)] sm:-mx-6 sm:px-6 md:static md:z-auto md:mx-0 md:px-0 md:pt-8 md:pb-7 md:shadow-none dtiny:pt-5 dtiny:pb-5">
        <div className="flex items-center gap-2 md:gap-2.5">
          <label className="relative flex h-[42px] min-w-0 flex-1 items-center gap-3 rounded-2xl bg-[#f4f4f4] pr-2 pl-3 focus-within:ring-2 focus-within:ring-ink/25 md:h-[50px] md:max-w-[480px] md:gap-4 md:rounded-[20px] md:bg-[#f5f5f5] md:px-[15px]">
            <SearchIcon className="size-6 text-ink/60 md:size-[22px]" strokeWidth={1.5} />
            <span className="sr-only">Search brands</span>
            {/* 16px text: iPhones zoom the page in on tapping a field with smaller text. Only the placeholder is 14px (Figma). */}
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search brands"
              className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-ink outline-none placeholder:text-sm placeholder:text-black/40 md:placeholder:text-base [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/[0.08] text-ink hover:bg-ink/15 md:size-[30px]"
              >
                <CloseIcon className="size-3" strokeWidth={3} />
                <span className="sr-only">Clear search</span>
              </button>
            )}
          </label>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheetOpen(true)}
            className={cn(
              "relative grid size-[42px] shrink-0 place-items-center rounded-[14px] border-[1.33px] border-ink bg-white text-ink hover:bg-surface",
              "md:ml-auto md:size-[52px] md:rounded-[17.7px] md:border-[1.66px] md:border-[#111111]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
            )}
          >
            <SortArrowsIcon className="size-[42px] md:size-[52px]" />
            <span className="sr-only">Sort and filter</span>
            {/* Marks filters set in the sheet; hidden with them (SHOW_SHEET_FILTERS). */}
            {(SHOW_SHEET_FILTERS ? filtersActive : SHOW_ELIGIBLE_TOGGLE && eligibleOnly) && (
              <span aria-hidden="true" data-testid="filters-badge" className="absolute -top-1 -right-1 size-3 rounded-full bg-brand" />
            )}
          </button>
        </div>

        {partner && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setPartner(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink py-1.5 pr-2.5 pl-3.5 text-sm font-semibold text-white hover:bg-charcoal-soft"
            >
              {chosenPartner?.name ?? partnerById(partner).name}
              <CloseIcon className="size-4" />
              <span className="sr-only">Remove partner filter</span>
            </button>
          </div>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {loading ? "Loading rewards" : `${total} ${total === 1 ? "offer" : "offers"}`}
      </p>

      {visibleTiers.length > 0 ? (
        // Desktop (Figma D-08): a 340px tier column, 40px gap, three 233px cards in 740px. Narrower windows shrink the
        // tier column first, then drop to two card columns below 960px so the cards never get squeezed.
        <div className="mt-[9px] short:mt-2 md:mt-0 md:grid md:grid-cols-[minmax(200px,1fr)_minmax(0,476px)] md:grid-rows-[auto_auto_auto_1fr] md:items-start md:gap-x-6 md:gap-y-3 dwide:grid-cols-[minmax(220px,1fr)_minmax(0,740px)] dwide:gap-x-10">
          {visibleTiers.map((tier) => (
            <TierSection
              key={tier}
              tier={tier}
              items={lists[tier].items}
              total={lists[tier].total}
              loading={lists[tier].loading}
              expanded={expanded === tier}
              onToggle={() => pickTier(tier)}
              onViewAll={() => {
                trackCta("view_all");
                open("rewardsTier", encodeTierView(tier, filters));
              }}
              hasMore={lists[tier].hasMore}
              loadingMore={lists[tier].loadingMore}
              onLoadMore={lists[tier].loadMore}
              resetKey={filtersKey}
            />
          ))}
        </div>
      ) : loading ? (
        <div className="mt-12 flex justify-center">
          <Spinner label="Loading rewards" />
        </div>
      ) : trimmed ? (
        <>
          <p className="mt-3 text-base leading-[1.4] font-semibold tracking-[0.06em] text-muted md:mt-0">
            0 Brands For “{trimmed}”
          </p>
          <EmptyState
            className={cn(
              "pt-10 max-md:pt-12 max-md:[&>div]:mt-[19px] max-md:[&>h2]:mt-[15px] max-md:[&>p]:mt-[5px]",
              // Desktop (Figma D-08d): a 120px disc 28px under the count, a 24px title, a 188×56 button.
              "md:pt-7 md:pb-0 md:[&>span:first-child]:size-[120px] md:[&>span:first-child>svg]:size-[70px]",
              "md:[&>h2]:mt-[30px] md:[&>h2]:text-2xl md:[&>h2]:leading-[1.2] md:[&>p]:mt-[9px] md:[&>div:last-child]:mt-[27px]",
              // Shorter desktops: a smaller disc and tighter gaps keep Clear search clear of the nav.
              "dxshort:pt-4 dxshort:[&>span:first-child]:size-24 dxshort:[&>span:first-child>svg]:size-14 dxshort:[&>h2]:mt-5 dxshort:[&>div:last-child]:mt-5 dtiny:pt-0",
            )}
            icon={<StateSearchIcon />}
            title="Not found"
            description={
              // A search the firewall blocked (HTML or script-like text) never reaches the catalogue (QA B5-01).
              failed ? "We couldn't search for that. Remove any special characters and try again." : `Nothing matches “${trimmed}”.`
            }
            action={
              <button
                type="button"
                onClick={() => setQuery("")}
                className="inline-flex h-[46px] items-center rounded-lg border-2 border-ink px-5 text-xs font-bold tracking-[0.06em] text-ink uppercase hover:bg-surface md:h-14 md:w-[188px] md:justify-center md:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Clear search
              </button>
            }
          />
        </>
      ) : eligibleOnly ? (
        <EmptyState
          className="pt-[50px] max-md:px-0 max-md:pt-[58px] max-md:[&>div]:mt-3 max-md:[&>h2]:mt-[27px] [&>p]:text-balance max-md:[&>p]:leading-[21px]"
          icon={<StateGiftIcon />}
          title="Nothing to chew on, yet!"
          description="Collect more Points to unlock your first reward."
          action={
            <ViewButton
              view="enterCode"
              cta="enter_unique_code"
              onClick={() => setCodeEntryPoint("eligible_empty")}
              className={buttonVariants({ size: "lg", fullWidth: true })}
            >
              Enter unique code
            </ViewButton>
          }
        />
      ) : (
        <EmptyState
          className="pt-[50px]"
          icon={<StateGiftIcon />}
          title="No rewards here"
          description="Try another partner, or check back soon."
          action={
            filtersActive ? (
              <button
                type="button"
                onClick={() => {
                  setPartner(null);
                  setEligibleOnly(false);
                }}
                className="inline-flex h-[46px] items-center rounded-lg border-2 border-ink px-5 text-xs font-bold tracking-[0.06em] text-ink uppercase hover:bg-surface"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        labelledBy={sortHeadingId}
        showClose
        // Figma D-08f: the card sits 234px from the top, centred instead when the window is too short for that.
        dialogClassName="md:mt-[min(234px,max(24px,calc((100dvh-420px*var(--pz))/2)))]"
        // Figma 08f (phone): a 40x5 #a3a3a3 handle in a 30px strip, the title row 8px below it, 16px under the
        // options, and a 14px close cross (the icon draws it across 14 of its 24 units). D-08f (desktop): 23px sides,
        // 18px bottom, 24px corners, a 16px cross.
        className="pb-[calc(1rem+var(--safe-bottom))] sm:pb-6 md:rounded-[24px] md:px-[23px] md:pt-3.5 md:pb-[18px]"
        handleClassName="mb-[33px] h-[5px] rounded-[2px] bg-[#a3a3a3]"
        closeClassName="top-[50px] size-9 bg-[#f5f5f5] [&>svg]:size-6 [&>svg]:stroke-[1.5] sm:top-3 md:top-3.5 md:right-[23px] md:size-[41px] md:[&>svg]:size-[27px]"
      >
        <h2 id={sortHeadingId} className="pt-1 pb-[19px] text-2xl leading-[1.2] font-bold text-ink uppercase sm:pt-1.5 sm:pb-4 md:pt-1 md:pb-[22px] md:text-[28px]">
          Sort by
        </h2>
        <div role="radiogroup" aria-labelledby={sortHeadingId} className="flex flex-col gap-2 md:gap-[9px]">
          {SORT_OPTIONS.map((option) => {
            const active = (sort ?? DEFAULT_SORT) === option.key;
            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={`${option.label}. ${option.hint}`}
                onClick={() => {
                  if (option.key !== (sort ?? DEFAULT_SORT)) haptic("tap");
                  trackEvent("reward_sort", { sort_option: option.key });
                  setSort(option.key);
                  setSheetOpen(false);
                }}
                className={cn(
                  "flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border-2 px-4 py-2.5 text-left transition-colors md:min-h-[75px] md:rounded-[18px] md:py-2.5",
                  active ? "border-ink bg-white" : "border-transparent bg-[#f5f5f5] hover:border-line",
                )}
              >
                <span>
                  <span className="block text-base leading-[1.4] font-semibold text-ink">{option.label}</span>
                  <span className="mt-1 block text-xs leading-[1.5] text-muted md:mt-[5px] md:text-sm">{option.hint}</span>
                </span>
                {active ? (
                  <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-white md:size-[23px]">
                    <CheckIcon className="size-3" strokeWidth={3.5} />
                  </span>
                ) : (
                  <span aria-hidden="true" className="size-5 shrink-0 rounded-full border-[1.5px] border-[#ccc] bg-white md:size-[23px]" />
                )}
              </button>
            );
          })}
        </div>

        {hasOptionalFilters({ sheet: SHOW_SHEET_FILTERS, eligible: SHOW_ELIGIBLE_TOGGLE }) && (
          <div className="mt-5 border-t border-line pt-4 pb-2 md:mt-6 md:pt-5">
            {SHOW_ELIGIBLE_TOGGLE && (
              <Switch
                label="Eligible"
                checked={eligibleOnly}
                onChange={(on) => {
                  eligibleTurnedOn.current = on;
                  setEligibleOnly(on);
                }}
                className="justify-between"
              />
            )}
            {SHOW_SHEET_FILTERS && homePartners.length > 0 && (
              <>
                <h3 className="mt-5 text-xs font-semibold tracking-[0.12em] text-muted uppercase">Partner</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[null, ...homePartners.map((item) => item.id)].map((id) => {
                    const active = partner === id;
                    return (
                      <button
                        key={id ?? "all"}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPartner(id)}
                        className={cn(
                          "rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors",
                          active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink/40",
                        )}
                      >
                        {id ? (homePartners.find((item) => item.id === id)?.name ?? partnerById(id).name) : "All partners"}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
