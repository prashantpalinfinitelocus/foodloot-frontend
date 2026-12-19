import { formatRupees } from "@/lib/utils/format";

/** Puts the first partner in the middle (it is also the default pick), as in the design. */
export function centreFirst<T>(items: readonly T[]): T[] {
  if (items.length < 3) return [...items];
  const [first, second, ...rest] = items as [T, T, ...T[]];
  return [second, first, ...rest];
}

/**
 * One Loot description per partner, always adding up to the Loot total: "3 rewards of ₹3,333" (count x value =
 * total), "One ₹9,999 reward" for a single coupon, and "₹9,999 in rewards" when the counts do not add up.
 */
export function lootRewardsLine(count: number, value: number, total: number): string {
  if (count <= 1) return `One ${formatRupees(total)} reward`;
  return count * value === total ? `${count} rewards of ${formatRupees(value)}` : `${formatRupees(total)} in rewards`;
}
