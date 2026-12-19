"use client";

import { useEffect, useState } from "react";

import { useAppData } from "@/components/common/app-data";
import { useAppView, ViewButton } from "@/components/common/app-view";
import { DAILY_LIMIT_NOTICE, DailyLimitSheet } from "@/components/features/code/daily-limit-sheet";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { CAMPAIGN } from "@/constants/campaign";
import { cn } from "@/lib/utils/cn";
import { formatRupees } from "@/lib/utils/format";

import { BrandRow } from "./brand-row";
import { CampaignBanner } from "./campaign-banner";
import { LootGoalCard } from "./loot-goal-card";

/** How full the glass looks once the Loot is unlocked (the foam just under the rim). */
const GLASS_FULL = 0.7;
/** Just short of full until the Loot is unlocked. */
const GLASS_LOCKED_MAX = 0.65;
/** A first code still shows some cola. */
const GLASS_MIN = 0.06;

/**
 * Glass level for a balance: empty at 0, then in step with the share of the Loot goal reached (a quarter of the
 * Points, a quarter of the glass), full once unlocked.
 */
export function glassLevel(balance: number, threshold: number, unlocked: boolean): number {
  if (unlocked) return GLASS_FULL;
  if (balance <= 0 || threshold <= 0) return 0;
  return Math.min(GLASS_LOCKED_MAX, Math.max(GLASS_MIN, GLASS_FULL * (balance / threshold)));
}

export function HomeScreen({ notice }: { notice?: string }) {
  const { replace } = useAppView();
  const [limitOpen, setLimitOpen] = useState(notice === DAILY_LIMIT_NOTICE);
  const { lootGoal } = CAMPAIGN;
  const { balance, lootUnlocked, lootClaim, loot, homePartners, pourPending, clearPour } = useAppData();
  const amount = formatRupees(loot.valueInr);
  // The cola pours once, on the first Home after a code added Points; any other visit shows the glass already filled.
  const [animatePour] = useState(pourPending);
  useEffect(() => {
    if (animatePour) clearPour();
  }, [animatePour, clearPour]);

  const cta =
    lootUnlocked && !lootClaim
      ? ({ view: "loot", label: "Claim your Loot", cta: "claim_your_loot" } as const)
      : balance > 0
        ? ({ view: "rewards", label: "Redeem", cta: "redeem" } as const)
        : ({ view: "howToParticipate", label: "How to participate", cta: "how_to_participate" } as const);

  return (
    <div className="flex flex-1 flex-col overflow-x-clip pb-6 md:pb-0 dtall:justify-center">
      {/* overflow-x-clip: the loot card's pouring bottle may reach past the screen edge; never scroll sideways. */}
      <Container width="content" className="px-0 sm:px-6 sm:pt-6 md:max-w-[1168px] md:pt-5 dshort:pt-3">
        <CampaignBanner />
      </Container>

      {/* The design lays out ~721px of page (393x852 minus status and browser bars). On taller
          phones, the card, button and brand cards scale up (tall:) and any height left is spread between the
          sections instead of leaving a gap above the nav; on short ones (short:, e.g. iPhone SE) the gaps tighten so
          the brand cards clear the nav.
          Desktop (Figma "desktop" 05): one 1120px column; from lg the brand cards sit inside the Loot card, between
          its text and the glass (a grid overlay, so they still come after the button for screen readers). */}
      <Container className="mt-5 flex max-w-xl flex-col items-center gap-5 short:mt-3 short:gap-2.5 xshort:mt-2 xshort:gap-2 tall:mt-7 tall:gap-7 max-md:flex-1 max-md:justify-evenly sm:mt-8 sm:gap-6 md:grid md:max-w-[1168px] md:grid-cols-1 md:justify-items-center md:gap-5 dshort:mt-5 dshort:gap-4">
        <section aria-labelledby="loot-heading" className="w-full animate-fade-up md:col-start-1 md:row-start-1">
          <h2 id="loot-heading" className="sr-only">
            Grand prize
          </h2>
          <LootGoalCard
            className="w-full"
            amount={loot.valueInr}
            pour={glassLevel(balance, loot.threshold, lootUnlocked)}
            label={lootUnlocked ? lootGoal.unlockedLabel : lootGoal.lockedLabel}
            caption={lootUnlocked ? lootGoal.unlockedCaption : lootGoal.lockedCaption}
            animatePour={animatePour}
            footnote={
              <>
                *Voucher worth{" "}
                <b className="font-bold">{lootUnlocked ? amount : `${amount} ${lootGoal.lockedFootnote}`}</b>
              </>
            }
            action={
              <ViewButton
                view="loot"
                cta="loot_card"
                transition="push"
                className="absolute inset-0 z-20 rounded-[inherit] focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ink"
              >
                <span className="sr-only">See the {amount} Loot</span>
              </ViewButton>
            }
          />
        </section>

        <ViewButton
          view={cta.view}
          cta={cta.cta}
          transition="dissolve"
          className={buttonVariants({
            variant: "dark",
            className: cn(
              "h-[42px] animate-fade-up rounded-2xl px-5 text-xs leading-[1.5] tracking-[0.06em] tall:h-12 tall:text-[0.8125rem]",
              cta.view === "loot" ? "min-w-44 tall:min-w-48" : "w-[200px] tall:w-[220px]",
              "md:row-start-2 md:h-[51px] md:w-auto md:min-w-[162px] md:rounded-[20px] md:px-[25px] md:text-sm md:shadow-[0_5px_0_0_#ff000b]",
            ),
          })}
          style={{ animationDelay: "100ms" }}
        >
          {cta.label}
        </ViewButton>

        {homePartners.length > 0 && (
          <section
            aria-labelledby="brands-heading"
            className={cn(
              "w-full md:row-start-3 md:mt-0 md:w-auto",
              "lg:relative lg:z-30 lg:col-start-1 lg:row-start-1 lg:ml-[311px] lg:self-center lg:justify-self-start",
            )}
          >
            <h2 id="brands-heading" className="sr-only">
              Redeem at your favourite restaurants
            </h2>
            <BrandRow brands={homePartners} />
          </section>
        )}
      </Container>
      <DailyLimitSheet
        open={limitOpen}
        onClose={() => {
          setLimitOpen(false);
          replace("home");
        }}
      />
    </div>
  );
}
