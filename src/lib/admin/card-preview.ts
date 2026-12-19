import type { Tier } from "@/constants/admin";
import type { AssetSource } from "@/constants/assets";
import { formatNumber } from "@/lib/utils/format";

export type PreviewMode = "mobile" | "desktop";

/** What the admin form hands to the preview; also the postMessage payload between the form and its preview frame. */
export interface CardPreviewData {
  mode: PreviewMode;
  partnerName: string;
  logoUrl: string;
  imageUrl: string;
  offer: string;
  subtitle: string;
  tier: Tier;
  /** Points cost as typed; empty or 0 shows a dash. */
  pointsCost: string;
}

export const PREVIEW_READY = "fl-card-preview-ready";
export const PREVIEW_DATA = "fl-card-preview-data";

/** Widths of the preview frame: below md (768px) the user site's mobile card applies, at md and up its desktop card. */
export const PREVIEW_FRAME = {
  mobile: { width: 320, height: 300, card: 170 },
  desktop: { width: 768, height: 364, card: 233 },
} as const;

/** Structurally the same as the user-site card's partner (OfferCardPartner). */
export interface CardPartner {
  name: string;
  logo: AssetSource | null;
  scene: AssetSource | null;
}

const httpsUrl = (value: string): string | null => (/^https:\/\/\S+$/i.test(value.trim()) ? value.trim() : null);

/** The partner the user-site card needs: logo and scene (card image) as sources, only for usable https links. */
export function toCardPartner(data: Pick<CardPreviewData, "partnerName" | "logoUrl" | "imageUrl">): CardPartner {
  const logo = httpsUrl(data.logoUrl);
  const scene = httpsUrl(data.imageUrl);
  return {
    name: data.partnerName || "Partner",
    logo: logo ? { src: logo, width: 110, height: 110 } : null,
    scene: scene ? { src: scene, width: 466, height: 280 } : null,
  };
}

/** The stub text the user-site card shows for an available reward. */
export function pointsLabel(pointsCost: string): string {
  const points = Number(pointsCost);
  return Number.isFinite(points) && points > 0 ? `${formatNumber(points)} Points` : "– Points";
}

/** The card's offer line: the site shows the reward name and its subtitle together. */
export const offerLine = (offer: string, subtitle: string): string => `${offer.trim() || "Offer text"} ${subtitle.trim()}`.trim();

export function isPreviewData(value: unknown): value is CardPreviewData {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (v.mode === "mobile" || v.mode === "desktop") && typeof v.partnerName === "string" && typeof v.offer === "string" && typeof v.tier === "string";
}
