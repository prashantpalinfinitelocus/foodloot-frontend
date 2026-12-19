"use client";

import { useState } from "react";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { CLAIM_FAILURES } from "@/constants/analytics";
import { trackEvent } from "@/lib/analytics/gtag";
import { haptic } from "@/lib/utils/haptics";
import type { PartnerId } from "@/types/rewards";

/** Claims the Loot for one partner and moves to the "Loot claimed" screen on success. */
export function useLootClaim() {
  const { claimLoot, partnerById } = useAppData();
  const { replace } = useAppView();
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<{ message: string; checkWins: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const claim = async (partnerId: PartnerId) => {
    setClaiming(true);
    setError(null);
    const result = await claimLoot(partnerId);
    const partner = { partner_name: partnerById(partnerId).name };
    if (result.ok) {
      const { rewards } = result.data;
      trackEvent("bumper_claim_result", {
        ...partner,
        result: "success",
        voucher_count: rewards.length,
        points_spent: rewards.reduce((sum, win) => sum + win.pointsPaid, 0),
      });
      haptic("celebrate");
      replace("lootClaimed");
      return;
    }
    trackEvent("bumper_claim_result", { ...partner, result: "failed", failure_reason: CLAIM_FAILURES[result.code] });
    haptic("error");
    setClaiming(false);
    setAttempt((value) => value + 1);
    // An unknown failure may still have issued the Loot: point to My wins (QA B5-03).
    setError({ message: result.message, checkWins: result.code === "SERVICE_ERROR" });
  };

  return { claim, claiming, error, attempt };
}
