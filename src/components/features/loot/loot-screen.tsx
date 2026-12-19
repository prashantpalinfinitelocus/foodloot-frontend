"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { PartnerLogoImage } from "@/components/common/brand/partner-logo-image";
import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { CheckIcon } from "@/components/icons";
import { LootLockIcon } from "@/components/icons/loot-icons";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ClaimError } from "@/components/features/rewards/claim-error";
import { CAMPAIGN } from "@/constants/campaign";
import { trackCta } from "@/lib/analytics/visit";
import { cn } from "@/lib/utils/cn";
import { formatNumber, formatRupees } from "@/lib/utils/format";
import type { PartnerId } from "@/types/rewards";

import { LootClaimedScreen } from "./loot-claimed-screen";
import { centreFirst, lootRewardsLine } from "./loot-copy";
import { LootPartnerScreen } from "./loot-partner-screen";
import { useLootClaim } from "./use-loot-claim";

/** Side cards fan out from behind the middle card. */
function cardMotion(index: number) {
  switch (index) {
    case 0:
      return { x: "96px", rotate: "-6deg", y: "4px", scale: 1, delay: "0.1s" };
    case 2:
      return { x: "-96px", rotate: "6deg", y: "4px", scale: 1, delay: "0.1s" };
    default:
      return { x: "0px", rotate: "0deg", y: "0px", scale: 1, delay: "0s" };
  }
}

export function LootScreen({ initialPartner }: { initialPartner?: string }) {
  const { loot, lootClaim } = useAppData();
  const { replace } = useAppView();
  const claimedLoot = Boolean(lootClaim) && !initialPartner;
  // A Loot that is already claimed has its own screen (Figma 15 / 15b): the codes, not the locked layout.
  useEffect(() => {
    if (claimedLoot) replace("lootClaimed");
  }, [claimedLoot, replace]);
  if (claimedLoot) return <LootClaimedScreen />;

  const offered = (id: PartnerId) => loot.options.length === 0 || loot.options.some((option) => option.partnerId === id);

  if (initialPartner && offered(initialPartner)) return <LootPartnerScreen partnerId={initialPartner} />;
  return <LootOverview offered={offered} />;
}

function LootOverview({ offered }: { offered: (id: PartnerId) => boolean }) {
  const { lootUnlocked, lootClaim, loot, partners, partnerById, balance } = useAppData();
  const { open } = useAppView();
  const { claim, claiming, error } = useLootClaim();
  const goal = CAMPAIGN.lootGoal;

  // The partners come from the backend Loot options; the content list is only the fallback for a backend that lists none.
  const partnerOrder = loot.options.length > 0 ? loot.options.map((option) => option.partnerId) : partners.map((item) => item.id);
  const displayOrder = centreFirst(partnerOrder);
  const optionOf = (id: PartnerId) => loot.options.find((option) => option.partnerId === id);
  const sceneOf = (id: PartnerId) => {
    const image = optionOf(id)?.imageUrl;
    return image ? { src: image, width: 280, height: 330, remote: true } : { ...partnerById(id).scene, remote: false };
  };
  // Preselect the first partner that can be claimed; if none can, nothing is selected and Claim stays off.
  const startPartner = partnerOrder.find(offered) ?? null;
  const [picked, setPartner] = useState<PartnerId | null>(null);
  const partner = picked ?? (lootClaim?.partnerId && offered(lootClaim.partnerId) ? lootClaim.partnerId : startPartner);

  const chosen = partner ? optionOf(partner) : undefined;
  const youGet = `${chosen ? lootRewardsLine(chosen.count, chosen.faceValueInr, loot.valueInr) : lootRewardsLine(goal.rewardCount, goal.rewardValue, loot.valueInr)} from that partner`;
  const picking = lootUnlocked && !lootClaim;

  return (
    <div className="flex flex-1 flex-col">
      <section
        aria-labelledby="loot-heading"
        className="rounded-b-[28px] bg-charcoal pb-[23px] text-white max-md:pt-[3.625rem] short:pb-4 short:max-md:pt-12 md:rounded-b-[32px] md:pt-3 md:pb-10 dshort:pt-0 dshort:pb-7 dxxxshort:pb-5"
      >
        {/* Desktop (Figma D-14 / D-14u, 4328:8196): 140×165 photos, a 50px lock, a 28px amount. */}
        <Container width="content" className="flex flex-col items-center text-center">
          {/* Shorter desktop windows scale the photos down (165px, then 119px and 99px tall); short phones do too. */}
          <div aria-hidden="true" className="relative flex h-[132px] justify-center short:[zoom:0.8] xshort:[zoom:0.7] md:h-[165px] dshort:[zoom:0.72] dxxxshort:[zoom:0.6]">
            {displayOrder.map((id, index) => {
              const motion = cardMotion(index);
              const scene = sceneOf(id);
              return (
                <span
                  key={id}
                  style={
                    {
                      "--card-x": motion.x,
                      "--card-rotate": motion.rotate,
                      "--card-y": motion.y,
                      "--card-scale": motion.scale,
                      animationDelay: motion.delay,
                    } as CSSProperties
                  }
                  className={cn(
                    "relative -mx-3 block h-[132px] w-28 animate-loot-card overflow-hidden rounded-2xl border-[3px] border-white bg-charcoal-soft shadow-[0_8px_20px_rgb(0_0_0/0.35)]",
                    "md:-mx-[12.5px] md:h-[165px] md:w-[140px] md:rounded-[20px] md:border-[3.75px] md:shadow-[0_10px_25px_rgb(0_0_0/0.35)]",
                    index === 1 && "z-10",
                  )}
                >
                  {scene.src && <Image src={scene.src} alt="" fill unoptimized={scene.remote} sizes="(min-width: 768px) 140px, 112px" className="object-cover" />}
                </span>
              );
            })}
            {!lootUnlocked && (
              <span className="absolute top-[92px] left-1/2 z-20 grid size-10 -translate-x-1/2 place-items-center rounded-full bg-white shadow-[0_8px_20px_rgb(0_0_0/0.25)] md:top-[118px] md:size-[50px] md:shadow-[0_10px_25px_rgb(0_0_0/0.35)]">
                <LootLockIcon />
              </span>
            )}
          </div>
          <span className="mt-2.5 rounded-xl border border-brand bg-white px-1.5 py-1 text-xs leading-[18px] font-semibold tracking-[0.14em] text-brand uppercase md:mt-[13px] md:rounded-[15px] md:px-[7.5px] md:py-[5px] md:text-sm md:leading-[21px]">
            Loot
          </span>
          <h1 id="loot-heading" className="text-[2.625rem] leading-[1.2] font-bold short:text-4xl md:text-[28px]">
            {formatRupees(loot.valueInr)}
          </h1>
          <p className="text-sm leading-[1.4] font-semibold text-white/80 md:text-base">{goal.tagline}</p>
        </Container>
      </section>

      {/* Desktop: a 788px column, 48px under the band. While picking in a window under 1008px tall it splits in two:
          status and partners on the left, the facts and Claim on the right, so Claim stays clear of the floating nav. */}
      <Container
        width="content"
        className={cn(
          "relative -mt-[11px] flex flex-1 flex-col pb-6 md:mt-12 md:max-w-[836px] md:pb-0 dshort:mt-8 dxxxshort:mt-5",
          picking && "dshort:grid dshort:grid-cols-2 dshort:content-start dshort:gap-x-10",
        )}
      >
        <div className="flex items-center gap-4 rounded-2xl bg-surface px-5 py-4 short:py-3 md:gap-5 md:rounded-[20px] md:px-[25px] md:py-5 dshort:col-start-1 dshort:row-start-1 dshort:py-3.5 dxxxshort:py-3">
          {lootUnlocked ? (
            <span className="grid size-10 shrink-0 place-items-center rounded-full border-4 border-white bg-brand text-white md:size-[50px] md:border-[5px]">
              <CheckIcon className="size-5 md:size-6" />
            </span>
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white md:size-[50px]">
              <LootLockIcon />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-base leading-[1.4] font-semibold text-ink">
              {lootClaim ? "Claimed" : lootUnlocked ? "Unlocked" : "Locked for now"}
            </p>
            <p className="mt-0.5 text-xs leading-[18px] font-medium text-muted md:text-sm md:leading-[21px]">
              {lootClaim
                ? `You picked ${partnerById(lootClaim.partnerId).name}.`
                : lootUnlocked
                  ? "Pick your partner, then claim your Loot."
                  : `Unlocks at ${formatNumber(loot.threshold)} Points · ${formatNumber(Math.max(0, loot.threshold - balance))} to go`}
            </p>
          </div>
        </div>

        {picking && (
          <fieldset className="mt-3 md:mt-[15px] dshort:col-start-1 dshort:row-start-2">
            <legend className="text-xs leading-[18px] font-semibold tracking-[0.06em] text-muted uppercase md:text-sm md:leading-[21px]">
              Pick your partner
            </legend>
            <div className={cn("mt-3 grid gap-2 md:mt-[15px] md:gap-2.5", displayOrder.length >= 3 ? "grid-cols-3" : displayOrder.length === 2 ? "grid-cols-2" : "mx-auto max-w-[140px] grid-cols-1")}>
              {displayOrder.map((id) => {
                const selected = id === partner;
                const choice = partnerById(id);
                const available = offered(id);
                return (
                  <label
                    key={id}
                    className={cn(
                      "relative flex h-[106px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 px-2 text-center transition-colors",
                      "short:h-[92px] xshort:h-[84px] md:h-[131px] md:gap-2.5 md:rounded-[20px] md:border-[2.5px] dshort:h-[104px] dshort:gap-2 dxxxshort:h-[92px]",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink",
                      selected ? "border-ink bg-white" : "border-transparent bg-surface hover:border-line",
                      !available && "cursor-not-allowed opacity-40",
                    )}
                  >
                    <input
                      type="radio"
                      name="loot-partner"
                      value={id}
                      checked={selected}
                      disabled={!available}
                      onChange={() => setPartner(id)}
                      className="sr-only"
                    />
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full border-2 border-white bg-brand text-white md:top-2 md:right-2 md:size-[25px] md:border-[2.5px]"
                      >
                        <CheckIcon className="size-2.5 md:size-3" />
                      </span>
                    )}
                    {choice.logo && (
                      <PartnerLogoImage
                        logo={choice.logo}
                        unoptimized={choice.logoRemote}
                        className="size-12 bg-white shadow-[1px_2px_6px_rgb(0_0_0/0.15)] xshort:size-10 md:size-[60px] dshort:size-12 dxxxshort:size-11"
                      />
                    )}
                    <span className="text-xs leading-[18px] font-semibold whitespace-nowrap text-ink md:text-sm md:leading-[21px]">
                      {choice.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        <dl className={cn("mt-3 border-t border-line md:mt-[15px]", picking && "dshort:col-start-2 dshort:row-start-1 dshort:mt-0 dshort:self-start")}>
          <Fact label="Limit">{goal.limit}</Fact>
          <Fact label="You get">{youGet}</Fact>
        </dl>

        {error && <ClaimError className="mt-4 dshort:col-span-2" {...error} />}

        {/* Figma 14 / D-14: the button sits at the foot of the screen on phones (24px below the list at least); on
            desktop a centred 360×60 button 205px below the list, or 20px below the partner picker (D-14u). Shorter
            desktop windows close the gap. */}
        <div
          className={cn(
            "mt-auto pt-1.5 md:mx-auto md:mt-0 md:w-[360px]",
            picking ? "md:pt-5 dshort:col-start-2 dshort:row-start-2 dshort:w-full dshort:self-end dshort:pt-0" : "md:pt-[205px] dmid:pt-[120px] dshort:pt-12 dxxxshort:pt-8",
          )}
        >
          {lootClaim ? (
            <Button size="lg" fullWidth className={ctaClass} onClick={() => {
                trackCta("view_your_loot");
                open("lootClaimed");
              }}>
              View your Loot
            </Button>
          ) : lootUnlocked ? (
            <Button
              size="lg"
              fullWidth
              className={ctaClass}
              loading={claiming}
              loadingText="Claiming"
              disabled={!partner}
              onClick={() => {
                trackCta("claim_your_loot");
                if (partner) void claim(partner);
              }}
            >
              Claim your Loot
            </Button>
          ) : (
            <Button size="lg" fullWidth className={ctaClass} onClick={() => {
                trackCta("get_more_points");
                open("enterCode");
              }}>
              Get more Points
            </Button>
          )}
        </div>
      </Container>
    </div>
  );
}

const ctaClass = "md:h-[60px]";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-3 short:py-2.5 md:gap-[15px] md:py-[15px] dshort:py-3 dxxxshort:py-2.5">
      <dt className="shrink-0 text-xs leading-[18px] font-semibold tracking-[0.06em] text-muted uppercase md:text-sm md:leading-[21px]">
        {label}
      </dt>
      <dd className="text-right text-xs leading-[18px] font-semibold text-ink md:text-sm md:leading-[21px]">{children}</dd>
    </div>
  );
}
