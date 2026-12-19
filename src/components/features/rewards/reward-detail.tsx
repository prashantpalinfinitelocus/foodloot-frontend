"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";

import { PartnerLogoImage } from "@/components/common/brand/partner-logo-image";
import { LegalLink } from "@/components/common/legal-link";
import { CAMPAIGN } from "@/constants/campaign";
import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { PageBackLink } from "@/components/common/layout/page-back-link";
import { Button } from "@/components/ui/button";
import { HoldButton } from "@/components/ui/hold-button";
import { Sheet } from "@/components/ui/sheet";
import { CLAIM_FAILURES } from "@/constants/analytics";
import { useTrackOnce } from "@/hooks/use-track-once";
import { trackEvent } from "@/lib/analytics/gtag";
import { trackCta } from "@/lib/analytics/visit";
import { formatNumber, formatShortDate, withRupeeSign } from "@/lib/utils/format";
import { haptic } from "@/lib/utils/haptics";

import { ClaimError } from "./claim-error";
import { LookupLoading, RewardNotFound } from "./lookup-states";
import { TierPill } from "./tier-pill";

/** Figma's desktop disabled claim bar (D-D11): 60px, #e6e6e6 with muted text. */
const DESKTOP_DISABLED = "md:h-[60px] md:disabled:bg-[#e6e6e6] md:disabled:text-muted md:tracking-[0.06em]";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-ink/[0.08] pb-3 short:pb-2 md:pb-[15px] dlow:pb-2.5">
      <dt className="text-xs leading-[18px] font-semibold tracking-[0.06em] text-[#b0b0b0] uppercase md:text-sm md:leading-[21px]">
        {label}
      </dt>
      <dd className="mt-0.5 text-base leading-[1.4] text-ink short:text-sm md:mt-[3px] dxshort:text-[15px]">{value}</dd>
    </div>
  );
}

export function RewardDetail({ rewardId }: { rewardId: string | undefined }) {
  const { rewards, balance, config, claimReward, refreshReward, partnerById } = useAppData();
  const { replace, open } = useAppView();
  const soldOutHeadingId = useId();
  const termsHeadingId = useId();
  const [termsOpen, setTermsOpen] = useState(false);

  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<{ message: string; checkWins: boolean } | null>(null);
  const [soldOutOpen, setSoldOutOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // The reward this page last fetched: until then, one not loaded yet (a refresh, a shared link) is still on its way.
  const [fetched, setFetched] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!rewardId) return;
    void refreshReward(rewardId).finally(() => setFetched(rewardId));
  }, [rewardId, refreshReward]);

  const reward = rewards.find((item) => item.id === rewardId);
  const tracked = reward && {
    reward_id: reward.id,
    partner_name: partnerById(reward.partnerId).name,
    tier: reward.tier,
  };
  const rewardName = `${reward?.title ?? ""} ${reward?.subtitle ?? ""}`.trim();
  useTrackOnce(reward ? reward.id : null, () => {
    if (!reward || !tracked) return;
    trackEvent("reward_detail_view", {
      ...tracked,
      reward_name: rewardName,
      points_cost: reward.points,
      is_eligible: reward.stock !== "soldOut" && reward.points <= balance,
    });
  });
  if (!reward || !tracked) {
    return rewardId && fetched !== rewardId ? <LookupLoading label="Finding the reward" /> : <RewardNotFound />;
  }
  const partner = partnerById(reward.partnerId);
  const shortBy = reward.points - balance;
  const soldOut = reward.stock === "soldOut";
  // A reward saved without its line of description still says what it is, from its offer text when that adds anything.
  const about = reward.subtitle || (reward.offerText && reward.offerText !== reward.title ? reward.offerText : "");

  const claim = async () => {
    haptic("success");
    trackEvent("reward_claim_started", { ...tracked, points_cost: reward.points });
    setClaiming(true);
    setError(null);
    const result = await claimReward(reward.id);
    if (result.ok) {
      trackEvent("reward_redeemed", {
        ...tracked,
        reward_name: rewardName,
        points_spent: result.data.pointsPaid || reward.points,
        user_region: config?.region?.group,
      });
      replace("claim", result.data.id);
      return;
    }
    trackEvent("reward_claim_failed", {
      reward_id: tracked.reward_id,
      partner_name: tracked.partner_name,
      failure_reason: CLAIM_FAILURES[result.code],
    });
    setClaiming(false);
    setAttempt((value) => value + 1);
    haptic("error");
    if (result.code === "SOLD_OUT") setSoldOutOpen(true);
    // A claim that failed for an unknown reason may still have gone through: point to My wins (QA B5-03).
    else setError({ message: result.message, checkWins: result.code === "SERVICE_ERROR" });
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* Desktop (Figma D-D01…D-D12): "← Rewards", then a 536×550 scene beside the details card: always that shape,
          whatever the length of the details. */}
      <div className="mx-auto w-full max-w-5xl flex-1 max-md:flex max-md:flex-col md:grid md:max-w-[1168px] md:grid-cols-2 md:content-start md:items-start md:gap-x-12 md:gap-y-3 md:px-6 md:pt-5 dlow:pt-2 dxxxshort:gap-y-1 dxxxshort:pt-0">
        <PageBackLink label="Rewards" fallback="rewards" className="md:col-span-2" />
        {/* Phones: Figma's 393×238 shape at every width, so the top of the bottle is never cut off. The 60svh cap is for a phone held sideways. */}
        <div className="relative h-[calc(min(100vw*238/393,60svh)+env(safe-area-inset-top))] w-full shrink-0 overflow-hidden rounded-b-[28px] bg-charcoal md:aspect-[536/550] md:h-auto md:rounded-[28px]">
          {(reward.imageUrl || partner.scene) && (
            <Image
              src={reward.imageUrl ?? partner.scene?.src ?? ""}
              unoptimized={Boolean(reward.imageUrl)}
              alt={`${partner.name} meal with Coca-Cola`}
              fill
              preload
              sizes="(min-width: 768px) 536px, 100vw"
              className="object-cover object-[50%_85%] md:object-center"
            />
          )}
        </div>

        <div className="relative -mt-6 px-5 sm:px-6 max-md:flex max-md:flex-1 max-md:flex-col md:mt-0 md:px-0">
          <div>
            <div className="rounded-t-2xl rounded-b-lg bg-[#f4f4f4] p-4 short:p-3.5 md:rounded-t-[20px] md:rounded-b-[10px] md:bg-[#f5f5f5] md:p-5 dlow:p-4">
              <div className="flex items-center gap-3 md:gap-[15px]">
                {partner.logo && (
                  <PartnerLogoImage
                    logo={partner.logo}
                    unoptimized={partner.logoRemote}
                    className="size-12 shrink-0 bg-white short:size-10 md:size-[60px] dlow:size-12 dxshort:size-11 md:shadow-[1.25px_2.5px_8.75px_rgb(0_0_0/0.12)]"
                  />
                )}
                <p className="flex-1 truncate text-xl leading-[1.2] font-bold text-ink short:text-lg md:text-2xl dlow:text-xl">{partner.name}</p>
                <TierPill
                  tier={reward.tier}
                  tone="soft"
                  className="md:rounded-[15px] md:px-[7.5px] md:py-[5px] md:text-sm md:leading-[21px]"
                />
              </div>
              <h1 className="mt-2 text-2xl leading-[1.2] font-bold text-ink short:text-xl md:mt-2.5 md:text-[28px] dlow:text-2xl dxshort:mt-1.5">{reward.title}</h1>
              <p className="mt-1 text-base leading-[1.4] text-ink short:text-sm md:mt-[5px]">{about}</p>
            </div>

            <div className="relative rounded-t-lg rounded-b-2xl bg-[#f4f4f4] px-4 pt-3 pb-3.5 md:rounded-t-[10px] md:rounded-b-[20px] md:bg-[#f5f5f5] md:px-5 md:pt-[15px] md:pb-[17.5px] dlow:pt-3 dlow:pb-3.5">
              <span aria-hidden="true" className="absolute inset-x-4 top-0 border-t border-dashed border-ink/40 md:inset-x-5" />
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-xs leading-[18px] font-semibold tracking-[0.06em] text-muted uppercase md:text-sm md:leading-[21px]">
                  Costs
                </p>
                <p className="text-xs leading-[18px] text-muted md:text-sm md:leading-[21px]">
                  {shortBy > 0
                    ? `You have ${formatNumber(balance)}`
                    : `You'll have ${formatNumber(balance - reward.points)} left`}
                </p>
              </div>
              <p className="mt-1.5 text-xl leading-[1.2] font-bold text-ink short:mt-1 short:text-lg md:mt-[7.5px] md:text-2xl dlow:mt-1 dlow:text-xl">
                {formatNumber(reward.points)} Points
              </p>
            </div>
          </div>

          <dl className="mt-4 flex flex-col gap-3 short:mt-3 short:gap-2 md:mt-5 md:gap-[15px] dlow:mt-3 dlow:gap-2.5 dxxxshort:grid dxxxshort:grid-cols-2 dxxxshort:gap-x-6">
            {reward.minimumOrder.trim() && <InfoRow label="Minimum order" value={withRupeeSign(reward.minimumOrder)} />}
            <InfoRow label="Valid till" value={formatShortDate(reward.validTill)} />
          </dl>
          <div className="mt-6 flex flex-col items-start gap-3 short:mt-4 text-xs leading-[18px] text-ink md:mt-[30px] md:gap-[15px] md:text-sm md:leading-[21px] dlow:mt-4 dlow:gap-2.5 dxxxshort:mt-3">
            {/* Figma D01: one T&C line only; no support link. */}
            {reward.terms ? (
              <button type="button" onClick={() => setTermsOpen(true)} className="text-left font-semibold underline underline-offset-4 hover:text-brand">
                See T&amp;C for the full terms
              </button>
            ) : (
              <LegalLink href={CAMPAIGN.legal.termsUrl} className="font-semibold underline underline-offset-4 hover:text-brand">
                See T&amp;C for the full terms
              </LegalLink>
            )}
          </div>

          {error && <ClaimError className="mt-4" {...error} />}

          {/* Phones: held at the foot of the screen, the button 30px above it. */}
          <div className="max-md:mt-auto max-md:pt-6" />
          <div className="sticky bottom-(--legal-strip) -mx-5 border-t border-[#e6e6e6] bg-white px-5 pt-3 pb-[30px] short:pb-4 sm:-mx-6 sm:px-6 md:static md:mx-0 md:mt-6 md:border-0 md:p-0 dlow:mt-4">
            {soldOut ? (
              <Button size="lg" fullWidth disabled className={DESKTOP_DISABLED}>
                {reward.unavailableLabel ?? "Sold out right now"}
              </Button>
            ) : shortBy > 0 ? (
              <Button size="lg" fullWidth disabled className={DESKTOP_DISABLED}>
                Need {formatNumber(shortBy)} more Points
              </Button>
            ) : (
              <HoldButton key={attempt} onConfirm={claim} busy={claiming} className="dxshort:h-[52px]">
                Hold to claim · {formatNumber(reward.points)} Points
              </HoldButton>
            )}
          </div>
        </div>
      </div>

      <Sheet open={termsOpen} onClose={() => setTermsOpen(false)} labelledBy={termsHeadingId} showClose>
        <h2 id={termsHeadingId} className="text-xl leading-[1.2] font-bold text-ink uppercase">
          Terms for this reward
        </h2>
        <p className="mt-3 max-h-[50dvh] overflow-y-auto text-sm leading-[1.5] whitespace-pre-line text-ink">{reward.terms}</p>
        <LegalLink href={CAMPAIGN.legal.termsUrl} className="mt-4 inline-block text-sm font-semibold underline underline-offset-4 hover:text-brand">
          Read the full T&amp;Cs
        </LegalLink>
      </Sheet>

      <Sheet open={soldOutOpen} onClose={() => setSoldOutOpen(false)} labelledBy={soldOutHeadingId}>
        <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
          <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-white">
            {partner.food && (
              <Image
                src={partner.food.src}
                width={partner.food.width}
                height={partner.food.height}
                alt=""
                className="size-12 object-contain"
              />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold text-ink">{partner.name}</span>
            <span className="block text-sm text-muted">
              {reward.title}
              <br />
              {reward.subtitle}
            </span>
          </span>
          <span className="rounded-lg border-[1.5px] border-brand bg-[#ffe9ea] px-2 py-0.5 text-[0.6875rem] font-bold tracking-[0.12em] text-brand uppercase">
            Sold out
          </span>
        </div>
        <h2 id={soldOutHeadingId} className="mt-5 text-xl leading-[1.2] font-bold text-ink uppercase">
          Couldn&apos;t claim this one
        </h2>
        <p className="mt-1 text-xs leading-[1.5] text-muted">Currently unavailable. The last reward was claimed.</p>
        <Button
          size="lg"
          fullWidth
          className="mt-5"
          onClick={() => {
            trackCta("see_other_rewards");
            setSoldOutOpen(false);
            open("rewards");
          }}
        >
          See other rewards
        </Button>
      </Sheet>
    </div>
  );
}
