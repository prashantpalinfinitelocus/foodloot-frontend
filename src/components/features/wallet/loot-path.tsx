"use client";

import { useLayoutEffect, useRef, type ComponentType, type CSSProperties, type ReactNode } from "react";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { BottleCap } from "@/components/common/brand/bottle-cap";
import { CheckIcon, ChevronRightIcon } from "@/components/icons";
import { BurgerSilhouette, FriesSilhouette, GiftSilhouette, PizzaSilhouette } from "@/components/icons/loot-icons";
import { TIER_POINTS } from "@/constants/tiers";
import { cn } from "@/lib/utils/cn";
import { formatNumber, formatRupees } from "@/lib/utils/format";
import type { Reward, RewardTier } from "@/types/rewards";

/** Used when the catalogue has no reward of a tier to read the entry price from. */
export const DEFAULT_TIER_POINTS: Record<Exclude<RewardTier, "loot">, number> = TIER_POINTS;

const TIER_COPY: Record<RewardTier, { name: string; blurb: string; Icon: ComponentType<{ className?: string }> }> = {
  loot: { name: "Loot", blurb: "Big reward", Icon: GiftSilhouette },
  feast: { name: "Feast", blurb: "Loyalty reward", Icon: BurgerSilhouette },
  bite: { name: "Bite", blurb: "Habit reward", Icon: PizzaSilhouette },
  treat: { name: "Treat", blurb: "Entry wins", Icon: FriesSilhouette },
};

/** Entrance choreography (ms). Rows rise bottom to top, then the cap jumps up, the bar fills, the claims pop in. */
export const PATH_TIMING = {
  rowStagger: 140,
  capDelay: 450,
  barDelay: 800,
  claimDelay: 1300,
  claimStagger: 200,
} as const;

/**
 * Desktop (md+) lays the path out left to right. The cap travels along the track from its start while hopping
 * (its cap-jump keyframes), and the red bar grows behind it at the same pace.
 */
export const DESKTOP_TRAVEL = { duration: 1100, easing: "cubic-bezier(0.45, 0, 0.25, 1)" } as const;

const DESKTOP_QUERY = "(min-width: 768px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const matches = (query: string) => typeof window.matchMedia === "function" && window.matchMedia(query).matches;

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

export interface PathStop {
  tier: RewardTier;
  threshold: number;
  unlocked: boolean;
  next: boolean;
}

export interface LootPathModel {
  /** Top (Loot) to bottom (Treat). */
  stops: PathStop[];
  /** Index in `stops` the "You're here" marker sits before. */
  markerAt: number;
  /** The next stop to reach, if any. */
  nextStop: PathStop | undefined;
}

/** Cheapest reward of a tier, which is when that tier unlocks. */
export function tierEntryPoints(rewards: readonly Reward[], tier: Exclude<RewardTier, "loot">): number {
  const prices = rewards.filter((item) => item.tier === tier && item.points > 0).map((item) => item.points);
  return prices.length > 0 ? Math.min(...prices) : DEFAULT_TIER_POINTS[tier];
}

/** How far the balance has come between the last unlocked stop and the next one: 0 to 1. */
export function capProgress(balance: number, previousAt: number, nextAt: number): number {
  const span = nextAt - previousAt;
  if (span <= 0) return 0;
  return Math.min(1, Math.max(0, (balance - previousAt) / span));
}

/** Desktop: the cap's slot is 120px wide and the cap 40px, so it can slide 80px along the track. */
const CAP_TRAVEL_PX = 80;

export function buildLootPath(
  balance: number,
  thresholds: Record<RewardTier, number>,
  lootUnlocked: boolean,
): LootPathModel {
  const tiers: RewardTier[] = ["loot", "feast", "bite", "treat"];
  const base = tiers.map((tier) => ({
    tier,
    threshold: thresholds[tier],
    unlocked: tier === "loot" ? lootUnlocked || balance >= thresholds.loot : balance >= thresholds[tier],
  }));
  const markerAt = base.filter((stop) => !stop.unlocked).length;
  const stops = base.map((stop, index) => ({ ...stop, next: index === markerAt - 1 }));
  return { stops, markerAt, nextStop: stops[markerAt - 1] };
}

/**
 * Mobile: a vertical rail beside the row (top segment towards the Loot, bottom towards Treat).
 * Desktop: a horizontal 50px rail above the stop, node on the left, the track running right; the track's colours
 * are drawn once under the whole path (see LootPath), so the segments here only take up the space.
 */
function Rail({ top, bottom, children }: { top: "none" | "grey" | "red"; bottom: "none" | "grey" | "red"; children: ReactNode }) {
  const segment = (tone: "none" | "grey" | "red") =>
    cn("w-1 flex-1 md:h-[5px] md:w-auto md:bg-transparent", tone === "grey" && "bg-[#e6e6e6]", tone === "red" && "bg-brand");
  return (
    <span aria-hidden="true" className="flex w-8 shrink-0 flex-col items-center md:h-[50px] md:w-full md:flex-row-reverse">
      <span className={segment(top)} />
      {children}
      <span className={cn(segment(bottom), "md:hidden")} />
    </span>
  );
}

export function LootPath({ className }: { className?: string }) {
  const { balance, rewards, loot, lootUnlocked, lootClaim, config } = useAppData();
  const { open } = useAppView();
  const listRef = useRef<HTMLOListElement>(null);
  const capRef = useRef<HTMLSpanElement>(null);
  const travelRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  // The backend's tier levels win; the cheapest reward of a tier is only the fallback.
  const thresholds = {
    treat: config?.tierPoints.treat ?? tierEntryPoints(rewards, "treat"),
    bite: config?.tierPoints.bite ?? tierEntryPoints(rewards, "bite"),
    feast: config?.tierPoints.feast ?? tierEntryPoints(rewards, "feast"),
    loot: config?.tierPoints.loot ?? loot.threshold,
  };
  const { stops, markerAt, nextStop } = buildLootPath(balance, thresholds, lootUnlocked);
  // The cap slides along the track as Points grow, instead of sitting at a fixed spot before the next stop.
  const previousAt = stops[markerAt]?.threshold ?? 0;
  const capShift = nextStop ? Math.round(capProgress(balance, previousAt, nextStop.threshold) * CAP_TRAVEL_PX) : 0;

  // Mobile: the cap starts at the bottom of the path, so measure how far below its own spot that is.
  // Desktop: it starts at the left end of the track and travels right, the red bar growing behind it.
  // Both use layout offsets, which ignore transforms, so running animations can't skew the result.
  useLayoutEffect(() => {
    const list = listRef.current;
    const cap = capRef.current;
    const travel = travelRef.current;
    const bar = barRef.current;
    const row = cap?.closest("li");
    if (!list || !cap || !travel || !bar || !row) return;

    const desktop = matches(DESKTOP_QUERY);
    const capBottom = row.offsetTop + travel.offsetTop + travel.offsetHeight;
    cap.style.setProperty("--cap-from", desktop ? "0px" : `${Math.max(0, list.clientHeight - capBottom)}px`);

    // The bar is hidden below md; keeping it in sync on every resize means it's right after crossing into desktop.
    const capLeft = () => row.offsetLeft + travel.offsetLeft;
    const syncBar = () => {
      bar.style.width = `${capLeft() + travel.offsetWidth / 2}px`;
    };
    syncBar();

    const animations: Animation[] = [];
    if (desktop && !matches(REDUCED_MOTION_QUERY) && typeof travel.animate === "function") {
      const timing: KeyframeAnimationOptions = { ...DESKTOP_TRAVEL, delay: PATH_TIMING.capDelay, fill: "backwards" };
      animations.push(
        travel.animate([{ transform: `translateX(${-capLeft()}px)` }, { transform: "none" }], timing),
        bar.animate([{ width: "0px" }, { width: bar.style.width }], timing),
      );
    }
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(syncBar) : undefined;
    resize?.observe(list);
    return () => {
      resize?.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, [markerAt, capShift]);
  const rows = stops.length + 1;
  const tone = (between: number) => (between < 0 || between >= rows - 1 ? "none" : between < markerAt ? "grey" : "red");
  const rowIndex = (stopIndex: number) => (stopIndex < markerAt ? stopIndex : stopIndex + 1);
  /** 0 for the bottom row: everything enters from the bottom up. */
  const fromBottom = (row: number) => rows - 1 - row;

  const title = (tier: RewardTier) =>
    tier === "loot" ? `${TIER_COPY.loot.name} · ${formatRupees(loot.valueInr)}` : TIER_COPY[tier].name;

  // Desktop: the "you're here" slot is 120px wide (cap + a stretch of track), or just the cap at the end of the path.
  const markerLast = markerAt === 0;
  const marker = (
    <li
      key="marker"
      className={cn(
        "relative z-10 flex h-12 animate-wallet-rise items-stretch gap-2 md:h-[50px] md:shrink-0 md:flex-col",
        markerLast ? "md:w-10" : "md:w-[120px]",
      )}
      style={delay(fromBottom(markerAt) * PATH_TIMING.rowStagger)}
    >
      <Rail top={tone(markerAt - 1)} bottom={tone(markerAt)}>
        <span
          ref={travelRef}
          className="relative z-10 block size-10 md:left-[var(--cap-shift)] md:h-[50px] md:w-10 md:shrink-0"
          style={{ "--cap-shift": `${capShift}px` } as CSSProperties}
        >
          <span ref={capRef} data-testid="path-cap" className="block size-full animate-cap-jump" style={delay(PATH_TIMING.capDelay)}>
            <BottleCap
              withPlus
              className="absolute top-[-4px] left-[-10px] h-[54px] w-[60px] max-w-none md:top-[-5px] md:h-[67px]"
            />
          </span>
        </span>
      </Rail>
      <p
        className={cn(
          "flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 self-center",
          "md:absolute md:bottom-full md:mb-2.5 md:flex-nowrap md:gap-x-2.5 md:whitespace-nowrap",
          markerLast ? "md:right-0" : "md:left-0",
        )}
      >
        <span className="text-base leading-none font-bold tracking-[0.04em] text-brand uppercase">You&apos;re here</span>
        <span className="text-xs leading-none text-muted md:text-sm">
          {nextStop
            ? `${formatNumber(Math.max(0, nextStop.threshold - balance))} points to your ${TIER_COPY[nextStop.tier].name}`
            : "Everything unlocked"}
        </span>
      </p>
    </li>
  );

  // Claim buttons appear one by one from the bottom: Treat, then Bite, Feast and Loot.
  const unlockedFromBottom = stops.filter((stop) => stop.unlocked).map((stop) => stop.tier).reverse();
  const claimOrder = (tier: RewardTier) => Math.max(0, unlockedFromBottom.indexOf(tier));

  const items = stops.map((stop, index) => {
    const at = rowIndex(index);
    const { Icon, blurb } = TIER_COPY[stop.tier];
    const isLoot = stop.tier === "loot";
    const claimed = isLoot && Boolean(lootClaim);
    const toGo = Math.max(0, stop.threshold - balance);
    // Figma (16c, 16d): the next stop counts down only once some Points have gone towards it; before that it
    // reads like any locked stop.
    const started = toGo < stop.threshold;

    const status = stop.unlocked
      ? claimed
        ? "Claimed"
        : isLoot
          ? "Unlocked"
          : "unlocked"
      : stop.next && isLoot
        ? "Keep collecting."
        : stop.next && started
          ? `${formatNumber(toGo)} points to go`
          : `${formatNumber(stop.threshold)} points to unlock`;
    // Desktop puts an unlock price on its own line, without the dot.
    const statusOwnLine = !stop.unlocked && !(stop.next && (isLoot || started));

    const stopBody = "flex min-w-0 flex-1 items-center gap-2 py-3 short:py-2 xshort:py-1.5 md:flex-none md:flex-col md:items-start md:gap-3 md:py-0 md:pr-6";

    const body = (
      <>
        <span
          className={cn(
            "grid shrink-0 place-items-center rounded-full bg-surface",
            stop.next ? "size-20 md:size-[100px]" : "size-12 md:mt-10 md:size-[60px]",
          )}
        >
          <Icon className={stop.next ? "h-10 w-11 md:h-[50px] md:w-[55px]" : "h-6 w-[26px] md:h-[29px] md:w-[33px]"} />
        </span>
        <span
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-1 text-left md:w-full md:flex-none md:gap-[5px]",
            !stop.next && "md:pt-5",
          )}
        >
          {stop.next && (
            <span className="text-xs leading-none font-bold tracking-[0.04em] text-brand uppercase md:text-sm">Next up</span>
          )}
          {/* Figma 16 / D-16: 16px on the phone, 24px on desktop, on a line as tall as the text; the Loot's arrow stays
              beside its amount. */}
          <span className="text-base leading-none font-bold tracking-[0.04em] text-ink uppercase md:text-2xl lg:whitespace-nowrap">
            {title(stop.tier)}
            {isLoot && !stop.unlocked && <ChevronRightIcon className="ml-3 hidden size-4 align-[-1px] text-muted md:inline-block" />}
          </span>
          <span className="text-xs leading-[1.4] text-muted md:text-sm">
            {blurb}
            <span className={cn(statusOwnLine && "md:hidden")}> · </span>
            <span className={cn(statusOwnLine && "md:block")}>{status}</span>
          </span>
          {stop.next && (
            <span
              role="progressbar"
              aria-label={`Progress to ${TIER_COPY[stop.tier].name}`}
              aria-valuemin={0}
              aria-valuemax={stop.threshold}
              aria-valuenow={Math.min(balance, stop.threshold)}
              className="mt-1 h-2 overflow-hidden rounded-full bg-[#e6e6e6] md:mt-0 md:h-2.5"
            >
              <span
                data-testid="path-progress"
                className="block h-full animate-bar-grow rounded-full bg-brand"
                style={{
                  width: `${Math.min(100, (balance / Math.max(1, stop.threshold)) * 100)}%`,
                  ...delay(PATH_TIMING.barDelay),
                }}
              />
            </span>
          )}
        </span>
      </>
    );

    return (
      <li
        key={stop.tier}
        className="flex animate-wallet-rise items-stretch gap-2 md:min-w-0 md:flex-1 md:flex-col md:gap-4"
        style={delay(fromBottom(at) * PATH_TIMING.rowStagger)}
      >
        <Rail top={tone(at - 1)} bottom={tone(at)}>
          {stop.unlocked ? (
            <span className="relative grid size-6 shrink-0 place-items-center rounded-full bg-brand text-white md:size-[30px]">
              <CheckIcon className="size-3.5 md:size-[18px]" />
            </span>
          ) : (
            <span className="relative size-6 shrink-0 rounded-full border-2 border-[#cfcfcf] bg-white md:size-[30px] md:border-[2.5px]" />
          )}
        </Rail>
        {isLoot && !stop.unlocked ? (
          <button
            type="button"
            onClick={() => open("loot")}
            className={cn(stopBody, "rounded-2xl focus-visible:outline-2 focus-visible:outline-ink")}
          >
            {body}
            <ChevronRightIcon className="size-4 text-muted md:hidden" />
          </button>
        ) : (
          <div className={stopBody}>
            {body}
            {stop.unlocked && (
              <button
                type="button"
                // Figma: the wallet's Loot stop dissolves to the Loot page (250ms).
                onClick={() =>
                  isLoot
                    ? open(claimed ? "lootClaimed" : "loot")
                    : open("rewardsTier", stop.tier)
                }
                aria-label={`${claimed ? "View" : "Claim"} ${TIER_COPY[stop.tier].name} rewards`}
                className="h-9 w-[62px] shrink-0 animate-pop-in rounded-[4px] bg-brand px-0 text-xs leading-none font-bold tracking-[0.04em] text-white uppercase hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:h-[45px] md:w-auto md:rounded-[5px] md:px-2.5 md:text-sm"
                style={delay(PATH_TIMING.claimDelay + claimOrder(stop.tier) * PATH_TIMING.claimStagger)}
              >
                {claimed ? "View" : "Claim"}
              </button>
            )}
          </div>
        )}
      </li>
    );
  });

  const list = [...items.slice(0, markerAt), marker, ...items.slice(markerAt)];

  // Desktop reverses the top-to-bottom list into Treat → Loot from left to right. The track is drawn once
  // under the stops: grey end to end, red from the start to the cap.
  return (
    <div className={cn("relative", className)}>
      <span aria-hidden="true" className="absolute inset-x-0 top-12 hidden h-[5px] bg-[#e6e6e6] md:block" />
      <span ref={barRef} aria-hidden="true" data-testid="path-track" className="absolute top-12 left-0 hidden h-[5px] bg-brand md:block" />
      <ol ref={listRef} aria-label="Your path to the Loot" className="relative md:flex md:flex-row-reverse md:pt-[26px]">
        {list}
      </ol>
    </div>
  );
}
