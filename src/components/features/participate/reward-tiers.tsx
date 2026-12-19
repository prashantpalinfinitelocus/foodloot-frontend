import { TIER_ICONS } from "@/components/icons/rewards-icons";
import type { RewardTier } from "@/constants/campaign";
import { cn } from "@/lib/utils/cn";

export interface RewardTiersProps {
  tiers: readonly RewardTier[];
  className?: string;
}

/** How it works, "Reward tiers": one equal tile per tier, its red icon over its name (Figma "Tier tiles"). */
export function RewardTiers({ tiers, className }: RewardTiersProps) {
  return (
    <section aria-labelledby="reward-tiers-heading" className={cn("flex flex-col gap-2 md:gap-2.5", className)}>
      <h2
        id="reward-tiers-heading"
        className="text-xs leading-[1.5] font-semibold tracking-[0.06em] text-muted uppercase md:text-sm"
      >
        Reward tiers
      </h2>
      <ul className="grid grid-cols-4 gap-2 md:gap-2.5">
        {tiers.map((tier, index) => {
          const Icon = TIER_ICONS[tier.tier];
          return (
            <li
              key={tier.tier}
              style={{ animationDelay: `${index * 0.1}s` }}
              className="flex animate-fade-up flex-col items-center gap-2.5 rounded-2xl bg-[#f4f4f4] px-2 pt-[9px] pb-2 text-center md:rounded-[20px] md:py-[12.5px]"
            >
              <span aria-hidden="true" className="grid h-[22px] w-6 place-items-center text-brand md:size-[30px]">
                <Icon className="md:h-[25px] md:w-[30px]" />
              </span>
              <span className="text-base leading-[1.4] font-bold text-ink">{tier.name}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
