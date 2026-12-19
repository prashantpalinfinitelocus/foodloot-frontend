"use client";

import { ViewButton } from "@/components/common/app-view";
import { MissingState } from "@/components/features/not-found/missing-state";
import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/** While a page looks up the reward or win its address names. */
export function LookupLoading({ label }: { label: string }) {
  return (
    <div className="flex flex-1 items-center justify-center py-24">
      <Spinner label={label} />
    </div>
  );
}

/** A win the address names that the user doesn't have: a mistyped or someone else's link. */
export function WinNotFound() {
  return (
    <MissingState
      title="Win not found"
      description="We couldn't find this win on your account. Your wins are all in My wins."
      action={
        <ViewButton view="myWins" cta="see_my_wins" className={buttonVariants({ size: "lg", fullWidth: true })}>
          See my wins
        </ViewButton>
      }
    />
  );
}

/** A reward the address names that isn't in the catalogue: removed, or a mistyped link. */
export function RewardNotFound() {
  return (
    <MissingState
      title="Reward not found"
      description="This reward isn't available any more, or the link is mistyped."
      action={
        <ViewButton view="rewards" cta="browse_rewards" className={buttonVariants({ size: "lg", fullWidth: true, className: "tracking-[0.02em]" })}>
          Browse rewards
        </ViewButton>
      }
    />
  );
}
