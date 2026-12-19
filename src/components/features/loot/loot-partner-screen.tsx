"use client";

import Image from "next/image";

import { PartnerLogoImage } from "@/components/common/brand/partner-logo-image";
import { LegalLink } from "@/components/common/legal-link";
import { useAppData } from "@/components/common/app-data";
import { useAppView, ViewButton } from "@/components/common/app-view";
import { PageBackLink } from "@/components/common/layout/page-back-link";
import { Button } from "@/components/ui/button";
import { ClaimError } from "@/components/features/rewards/claim-error";
import { HoldButton } from "@/components/ui/hold-button";
import { CAMPAIGN } from "@/constants/campaign";
import { trackEvent } from "@/lib/analytics/gtag";
import { trackCta } from "@/lib/analytics/visit";
import { formatNumber, formatRupees, formatShortDate } from "@/lib/utils/format";
import type { PartnerId } from "@/types/rewards";

import { lootRewardsLine } from "./loot-copy";
import { useLootClaim } from "./use-loot-claim";

const factLabel = "text-xs leading-[18px] font-semibold tracking-[0.06em] text-subtle uppercase md:text-sm md:leading-[21px]";
const ctaClass = "md:h-[60px]";

/** The ₹9,999 Loot seen through one partner (opened from a Loot card in the catalogue). */
export function LootPartnerScreen({ partnerId }: { partnerId: PartnerId }) {
  const { balance, loot, lootUnlocked, lootClaim, rewards, campaign, partnerById } = useAppData();
  const { open } = useAppView();
  const { claim, claiming, error, attempt } = useLootClaim();
  const goal = CAMPAIGN.lootGoal;

  const partner = partnerById(partnerId);
  const cost = loot.threshold;
  const shortBy = Math.max(0, cost - balance);
  const option = loot.options.find((item) => item.partnerId === partnerId);
  const validTill = option?.validTill || rewards.find((item) => item.tier === "loot" && item.partnerId === partnerId)?.validTill || campaign.validTill;
  const sceneSrc = option?.imageUrl ?? partner.scene?.src;
  const alreadyClaimed = Boolean(lootClaim) || loot.alreadyClaimed;

  return (
    <div className="mx-auto flex w-full flex-1 flex-col md:max-w-[1168px] md:px-6 md:pt-5">
      <PageBackLink label="Rewards" fallback="rewards" />
      <div className="flex flex-1 flex-col md:mt-3 md:grid md:grid-cols-2 md:items-start md:gap-12">
        {/* Phones: Figma's 393×238 shape at every width, so the top of the bottle is never cut off. The 60svh cap is for a phone held sideways. */}
        <div className="relative h-[calc(min(100vw*238/393,60svh)+env(safe-area-inset-top))] w-full shrink-0 overflow-hidden rounded-b-[28px] bg-charcoal md:aspect-[536/550] md:h-auto md:rounded-[28px]">
          {sceneSrc && (
            <Image
              src={sceneSrc}
              unoptimized={Boolean(option?.imageUrl)}
              alt={`${partner.name} meal with Coca-Cola`}
              fill
              preload
              sizes="(min-width: 768px) 536px, 100vw"
              className="object-cover object-[50%_85%] md:object-center"
            />
          )}
        </div>

        <div className="relative -mt-6 flex flex-1 flex-col px-5 sm:px-6 md:mt-0 md:px-0">
          <div>
            <div className="rounded-t-2xl rounded-b-lg bg-surface p-4 md:rounded-t-[20px] md:rounded-b-[10px] md:p-5">
              <div className="flex items-center gap-2 md:gap-2.5">
                <span className="flex min-w-0 flex-1 items-center gap-3 md:gap-[15px]">
                  {partner.logo && (
                    <PartnerLogoImage
                      logo={partner.logo}
                      unoptimized={partner.logoRemote}
                      className="size-12 shrink-0 bg-white shadow-[1px_2px_7px_rgb(0_0_0/0.15)] md:size-[60px]"
                    />
                  )}
                  <span className="truncate text-xl leading-6 font-bold text-ink md:text-2xl md:leading-[1.2]">{partner.name}</span>
                </span>
                <span className="rounded-xl border border-brand bg-brand/10 px-1.5 py-1 text-xs leading-[18px] font-semibold tracking-[0.14em] text-brand uppercase md:rounded-[15px] md:px-[7.5px] md:py-[5px] md:text-sm md:leading-[21px]">
                  Loot
                </span>
              </div>
              <h1 className="mt-2 text-2xl leading-[1.2] font-bold text-ink md:mt-2.5 md:text-[28px]">
                {formatRupees(loot.valueInr)} of {partner.name}
              </h1>
              <p className="mt-1 text-base leading-[1.4] text-ink md:mt-[5px]">
                {option ? lootRewardsLine(option.count, option.faceValueInr, loot.valueInr) : lootRewardsLine(goal.rewardCount, goal.rewardValue, loot.valueInr)}
              </p>
            </div>
            <div className="rounded-t-lg rounded-b-2xl border-t border-dashed border-ink/20 bg-surface px-4 pt-3 pb-3.5 md:rounded-t-[10px] md:rounded-b-[20px] md:px-5 md:pt-[15px] md:pb-[17.5px]">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-xs leading-[18px] font-semibold tracking-[0.06em] text-muted uppercase md:text-sm md:leading-[21px]">
                  Costs
                </p>
                <p className="text-xs leading-[18px] text-muted md:text-sm md:leading-[21px]">
                  {shortBy > 0 ? `You have ${formatNumber(balance)}` : `You'll have ${formatNumber(balance - cost)} left`}
                </p>
              </div>
              <p className="mt-1.5 text-xl leading-6 font-bold text-ink md:mt-[7.5px] md:text-2xl md:leading-[1.2]">
                {formatNumber(cost)} Points
              </p>
            </div>
          </div>

          <dl className="mt-4 md:mt-5">
            <div className="border-b border-ink/8 pb-3 md:pb-[15px]">
              <dt className={factLabel}>Limit</dt>
              <dd className="mt-0.5 text-base leading-[1.4] text-ink">{goal.limit}</dd>
            </div>
            <div className="border-b border-ink/8 py-3 md:py-[15px]">
              <dt className={factLabel}>Valid till</dt>
              <dd className="mt-0.5 text-base leading-[1.4] text-ink">{formatShortDate(validTill)}</dd>
            </div>
          </dl>
          {/* Desktop only, as in the frame. */}
          <div className="mt-[15px] hidden flex-col items-start gap-[15px] text-sm leading-[21px] text-ink md:flex">
            <LegalLink href={CAMPAIGN.legal.termsUrl} className="font-semibold underline underline-offset-4 hover:text-brand">
              See T&amp;C for the full terms
            </LegalLink>
            <ViewButton view="help" onClick={() => trackEvent("support_click", { support_action: "open" })} className="underline underline-offset-4 hover:text-brand">
              Questions? Contact Coca-Cola support →
            </ViewButton>
          </div>

          {error && <ClaimError className="mt-4" {...error} />}

          <div className="sticky bottom-(--legal-strip) -mx-5 mt-auto border-t border-line bg-white px-5 pt-3 pb-[30px] short:pb-4 sm:-mx-6 sm:px-6 md:static md:mx-0 md:mt-6 md:border-0 md:p-0">
            {lootClaim ? (
              <Button size="lg" fullWidth className={ctaClass} onClick={() => {
                  trackCta("view_your_loot");
                  open("lootClaimed");
                }}>
                View your Loot
              </Button>
            ) : alreadyClaimed ? (
              <Button size="lg" fullWidth disabled className={ctaClass}>
                Loot already claimed
              </Button>
            ) : lootUnlocked ? (
              <HoldButton key={attempt} variant="loot" onConfirm={() => claim(partnerId)} busy={claiming}>
                Hold to claim · {formatNumber(cost)} Points
              </HoldButton>
            ) : (
              <Button size="lg" fullWidth disabled className={ctaClass}>
                Need {formatNumber(shortBy)} more Points
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
