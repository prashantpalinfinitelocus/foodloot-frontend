"use client";

import { useTrackOnce } from "@/hooks/use-track-once";
import { trackLanding } from "@/lib/analytics/visit";

/** Reports the landing page, which is otherwise a Server Component. Draws nothing. */
export function LandingAnalytics() {
  useTrackOnce("shown", trackLanding);
  return null;
}
