"use client";

import { ViewButton } from "@/components/common/app-view";
import { FieldMessage } from "@/components/ui/field-message";

/**
 * Why a claim didn't finish. When the reason is unknown (a lost or late answer, a server error) the claim may still
 * have gone through, so it also offers My wins, where an issued voucher shows up (QA B5-03).
 */
export function ClaimError({ message, checkWins, className }: { message: string; checkWins: boolean; className?: string }) {
  return (
    <div className={className}>
      <FieldMessage>{message}</FieldMessage>
      {checkWins && (
        <ViewButton
          view="myWins"
          cta="check_my_wins"
          className="mt-2 text-sm font-semibold text-brand underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
        >
          Check My wins
        </ViewButton>
      )}
    </div>
  );
}
