const DAY_MS = 24 * 60 * 60 * 1000;

export function isCampaignOver(validTill: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(validTill)) return false;
  const lastDay = Date.parse(`${validTill}T00:00:00+05:30`);
  if (Number.isNaN(lastDay)) return false;
  return now.getTime() >= lastDay + DAY_MS;
}
