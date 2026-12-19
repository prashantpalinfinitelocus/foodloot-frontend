"use client";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { GiftIcon } from "@/components/icons";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";
import type { PartnerId } from "@/types/rewards";

import { MyWins } from "./my-wins";
import { RewardsCatalogue } from "./rewards-catalogue";
import { winCardCount } from "./win-cards";

export interface RewardsHubProps {
  tab: "rewards" | "myWins";
  partner?: PartnerId;
}

export function RewardsHub({ tab, partner }: RewardsHubProps) {
  const { replace } = useAppView();
  const { winsTotal, lootClaim } = useAppData();

  const tabs = [
    { key: "rewards", label: "Rewards", icon: <GiftIcon className="size-6 md:size-[22px]" strokeWidth={1.5} /> },
    { key: "myWins", label: "My wins", count: winCardCount(winsTotal, lootClaim) },
  ] as const;

  return (
    <div className="flex-1">
      <div className="bg-charcoal">
        <Container>
          {/* Figma 08 / D-08: folder tabs (centred on desktop), the active one joined to the page by curves. The
              header overlaps this band by 1px, so on phones the tabs start below that or their round tops are cut. */}
          <div role="tablist" aria-label="Rewards" className="flex items-end gap-1 pt-px md:justify-center md:gap-[5px] md:pt-4">
            {tabs.map((item) => {
              const active = item.key === tab;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    if (!active) haptic("tap");
                    // Figma: tabs swap with a 200ms dissolve.
                    replace(item.key);
                  }}
                  className={cn(
                    "relative flex items-center gap-2 rounded-t-2xl px-4 text-xs leading-[18px] tracking-[0.06em] uppercase",
                    "md:gap-2.5 md:rounded-t-[20px] md:px-5 md:text-sm md:leading-[21px]",
                    "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink",
                    active
                      ? "-mb-px h-[calc(3rem+1px)] bg-white font-bold text-ink md:h-[61px]"
                      : "h-10 bg-white/10 font-semibold text-white/80 transition-colors hover:bg-white/15 hover:text-white md:h-[50px]",
                  )}
                >
                  {active && (
                    <>
                      {/* Figma "Join curve": 12px on phones, 15px on desktop, each 1px longer to overlap the tab and the page. */}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 -left-3 size-[13px] bg-[radial-gradient(circle_at_0_0,transparent_11.5px,white_12px)] md:-left-[15px] md:size-4 md:bg-[radial-gradient(circle_at_0_0,transparent_14.5px,white_15px)]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -right-3 bottom-0 size-[13px] bg-[radial-gradient(circle_at_100%_0,transparent_11.5px,white_12px)] md:-right-[15px] md:size-4 md:bg-[radial-gradient(circle_at_100%_0,transparent_14.5px,white_15px)]"
                      />
                    </>
                  )}
                  {"icon" in item && <span className={active ? "text-brand" : undefined}>{item.icon}</span>}
                  {item.label}
                  {"count" in item && item.count > 0 && (
                    <span className="grid size-5 place-items-center rounded-full bg-brand text-xs font-bold text-white md:size-[25px] md:text-sm">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Container>
      </div>

      <Container className={tab === "rewards" ? "pb-8" : "pt-6 pb-8 sm:pt-8"}>
        {tab === "rewards" ? <RewardsCatalogue initialPartner={partner} /> : <MyWins />}
      </Container>
    </div>
  );
}
