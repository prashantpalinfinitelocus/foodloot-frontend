import { cn } from "@/lib/utils/cn";
import type { RewardTier } from "@/types/rewards";

const LABEL: Record<RewardTier, string> = { treat: "Treat", bite: "Bite", feast: "Feast", loot: "Loot" };

export interface TierPillProps {
  tier: RewardTier;
  tone?: "card" | "soft";
  className?: string;
}

export function TierPill({ tier, tone = "card", className }: TierPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[10px] border-[1.5px] border-brand px-2 py-0.5 text-xs leading-[18px] font-semibold tracking-[0.14em] text-brand uppercase",
        tone === "card" ? "bg-white" : "bg-[#ffe9ea]",
        className,
      )}
    >
      {LABEL[tier]}
    </span>
  );
}

export function tierLabel(tier: RewardTier): string {
  return LABEL[tier];
}
