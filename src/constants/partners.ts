/** Partners the site ships local artwork and config for. Others come from the backend and still render. */
export const PARTNER_IDS = ["dominos", "mcdonalds", "wowMomo"] as const;

/** A partner's slug. Known partners use the ids above; partners created in the admin use their backend slug. */
export type PartnerId = string;

/** The order partners are listed on Home (Figma 05 / 05b); partners not named here follow, in the backend's order. */
export const PARTNER_DISPLAY_ORDER: readonly string[] = ["mcdonalds", "dominos", "wowMomo"];

/** A stable sort by `PARTNER_DISPLAY_ORDER`. */
export function sortPartners<T extends { id: string }>(partners: readonly T[]): T[] {
  const rank = (id: string) => {
    const index = PARTNER_DISPLAY_ORDER.indexOf(id);
    return index === -1 ? PARTNER_DISPLAY_ORDER.length : index;
  };
  return [...partners].sort((a, b) => rank(a.id) - rank(b.id));
}
