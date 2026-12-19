import type { AdminReward } from "@/types/admin";

/** What a reward the backend still holds back (details_complete = false) is missing, in the words the panel uses. */
export function missingDetail(reward: Pick<AdminReward, "detailsComplete" | "imageUrl" | "terms">): { short: string; sentence: string } | undefined {
  if (reward.detailsComplete) return undefined;
  if (!reward.imageUrl) return { short: "Card image missing", sentence: "Its card picture is still missing, so it stays hidden until you add one." };
  if (!reward.terms?.trim()) return { short: "Terms missing", sentence: "Its terms are still missing, so it stays hidden until you add them." };
  return { short: "Details missing", sentence: "Some of its details are still missing, so it stays hidden until you fill them in." };
}
