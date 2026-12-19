"use client";

import { useAppData } from "@/components/common/app-data";
import { ViewButton } from "@/components/common/app-view";
import { CopyCodeIcon } from "@/components/icons/loot-icons";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { COPY_FAILED_MESSAGE, CopyCodeButton, RedeemLink, useTrackCopy } from "@/components/features/rewards/reward-actions";
import { WinTicketCard } from "@/components/features/rewards/win-ticket-card";
import { Toast, useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";
import { formatRupees, formatShortDate } from "@/lib/utils/format";
import { haptic } from "@/lib/utils/haptics";
import type { Win } from "@/types/rewards";

/**
 * The rupee value shown beside each Loot code. A coupon title carries its own value only when the titles add up to the
 * Loot total ("₹5,000 off" + "₹4,999 off"); a Loot's titles usually all repeat the total ("₹9,999 of Wow! Momo"), which
 * would show the total on every row. In that case the total is shared across the codes, the first ones taking any
 * remainder rupee so the rows always add up to it.
 */
export function couponValues(claim: { total: number; rewards: readonly { title: string }[] }): number[] {
  const count = claim.rewards.length;
  if (count === 0) return [];
  const fromTitles = claim.rewards.map((reward) => Number(reward.title.replace(/\D/g, "")));
  if (fromTitles.every((value) => value > 0) && fromTitles.reduce((sum, value) => sum + value, 0) === claim.total) {
    return fromTitles;
  }
  const share = Math.floor(claim.total / count);
  const remainder = claim.total - share * count;
  return claim.rewards.map((_, index) => share + (index < remainder ? 1 : 0));
}

export function LootClaimedScreen() {
  const { lootClaim, partnerById } = useAppData();
  const toast = useToast();
  const trackCopy = useTrackCopy("loot_claimed");

  if (!lootClaim) {
    return (
      <Container className="py-24 text-center">
        <ViewButton view="loot" cta="see_the_loot" className={buttonVariants()}>
          See the Loot
        </ViewButton>
      </Container>
    );
  }

  const partner = partnerById(lootClaim.partnerId);
  const count = lootClaim.rewards.length;
  const values = couponValues(lootClaim);
  const single = count === 1 ? lootClaim.rewards[0] : undefined;

  const copy = async (win: Win) => {
    trackCopy(win);
    try {
      await navigator.clipboard.writeText(win.code);
      haptic("tap");
      toast.show("Code copied");
    } catch {
      toast.show(COPY_FAILED_MESSAGE);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* Desktop (Figma D-15, 4328:8348): the title on the 1120px column, the codes in a 788px one below. */}
      <div className="rounded-b-[28px] bg-charcoal pt-8 pb-[108px] text-white md:rounded-b-[32px] md:pt-3 md:pb-10 dshort:pb-7 dxxxshort:pb-5">
        {/* D-15b (one reward): the title sits on a 640px column over the card instead. */}
        <Container width="narrow" className={cn("md:max-w-[1168px]", single && "md:max-w-[640px] md:px-0 dmid:max-w-[1008px]")}>
          <p className="text-xs leading-[18px] font-semibold tracking-[0.06em] text-white/60 uppercase md:text-sm md:leading-[21px]">
            Loot claimed
          </p>
          <Heading
            as="h1"
            size="sm"
            className="mt-1.5 text-2xl leading-[1.2] tracking-[0.045em] text-white md:mt-[7.5px] md:text-[28px]"
          >
            {formatRupees(lootClaim.total)} of {partner.name}
          </Heading>
        </Container>
      </div>

      {count === 1 && single ? (
        // Figma 15b / D-15b: a Loot of one reward shows it as the code card with COPY CODE and REDEEM NOW.
        <Container width="narrow" className="-mt-[69px] flex flex-1 flex-col pb-6 md:mt-12 md:max-w-[560px] md:px-0 md:pb-0 dmid:grid dmid:max-w-[1008px] dmid:grid-cols-[560px_minmax(0,1fr)] dmid:items-center dmid:gap-x-12 dshort:mt-8 dxxshort:mt-6 dxxxshort:mt-5">
          <WinTicketCard win={single} />
          {/* D-15b: two 360px buttons, centred 55px under the card; beside it in shorter windows. */}
          <div className="mt-9 flex flex-col gap-3 md:mx-auto md:mt-[55px] md:w-[360px] md:gap-2.5 dmid:mt-0">
            <CopyCodeButton win={single} source="loot_claimed" className="md:h-[60px]" />
            <RedeemLink partnerId={lootClaim.partnerId} win={single} source="loot_claimed" label="Redeem now" className="md:h-[60px]" />
          </div>
        </Container>
      ) : (
      <Container width="narrow" className="-mt-[69px] flex flex-1 flex-col pb-6 md:mt-12 md:max-w-[836px] md:pb-0 dshort:mt-6 dxxxshort:mt-4">
        <section
          aria-labelledby="loot-codes-heading"
          className="flex flex-col gap-4 rounded-2xl bg-white p-4 md:gap-5 md:rounded-[20px] md:p-5"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="loot-codes-heading" className="text-base leading-[1.4] tracking-[0.06em] text-ink uppercase">
              {count} {count === 1 ? "Reward" : "Rewards"}
            </h2>
            <p className="text-base leading-[1.4] text-brand">Total {formatRupees(lootClaim.total)}</p>
          </div>
          <ul
            className={cn(
              "flex max-h-[21rem] flex-col gap-2 overflow-y-auto [mask-image:linear-gradient(to_bottom,#000_85%,transparent)] pb-4",
              "md:max-h-[451px] md:gap-2.5 dshort:max-h-[331px] dxshort:max-h-[271px] dxxxshort:max-h-[211px]",
              // Desktop shows six codes, then fades the seventh to hint at the rest (only when there is more).
              count > 6 ? "md:[mask-image:linear-gradient(to_bottom,#000_calc(100%-66px),transparent)]" : "md:[mask-image:none]",
              // Shorter windows show fewer rows (4, 3, then 2 and a half) and fade the last one the same way.
              count > 2 && "dshort:[mask-image:linear-gradient(to_bottom,#000_calc(100%-66px),transparent)]",
            )}
          >
            {lootClaim.rewards.map((reward, index) => (
              <li
                key={reward.id}
                className="flex h-12 shrink-0 items-center justify-between gap-3 rounded-2xl bg-surface pr-2 pl-4 md:h-[60px] md:rounded-[20px] md:pr-3.5 md:pl-5"
              >
                <span className="text-base text-ink">{formatRupees(values[index] ?? 0)}</span>
                <span className="flex items-center gap-1 md:gap-1.5">
                  <span className="text-xs leading-[18px] font-semibold text-ink select-all md:text-sm md:leading-[21px]">
                    {reward.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copy(reward)}
                    aria-label={`Copy code ${reward.code}`}
                    className="grid size-8 place-items-center rounded-lg text-ink hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-ink"
                  >
                    <CopyCodeIcon />
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <p className="-mt-4 text-xs leading-[18px] text-muted md:text-sm md:leading-[21px]">
            Valid till {formatShortDate(lootClaim.validTill)} · one reward per order
          </p>
        </section>

        <div className="mt-auto flex flex-col gap-3 pt-8 md:mx-auto md:mt-0 md:w-[360px] md:pt-[84px] dshort:pt-8 dxxxshort:pt-6">
          {/* Figma 15 / D-15: every code is from the same partner, so one Redeem now opens its order page. */}
          <RedeemLink
            partnerId={lootClaim.partnerId}
            win={lootClaim.rewards[0]}
            source="loot_claimed"
            label="Redeem now"
            variant="primary"
            className="md:h-[60px]"
          />
        </div>
      </Container>
      )}

      {/* Desktop (Figma D-15c): a 420px toast clear of the floating nav and its cap (Figma: 222px above the page end); it dissolves in over 150ms. */}
      <Toast
        message={toast.message}
        className={cn(
          "bottom-[calc(6.75rem+var(--safe-bottom))] md:bottom-[222px]",
          "md:[&>p]:max-w-[420px] md:[&>p]:animate-[dissolve_150ms_ease-out_both] md:[&>p]:gap-[13.8px] md:[&>p]:rounded-[18.4px] md:[&>p]:p-[18.4px]",
        )}
      />
    </div>
  );
}
