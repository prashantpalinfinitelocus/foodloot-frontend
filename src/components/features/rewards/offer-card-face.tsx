import Image from "next/image";
import type { ReactNode } from "react";

import { PartnerLogoImage } from "@/components/common/brand/partner-logo-image";
import type { AssetSource } from "@/constants/assets";
import { isSvgImage } from "@/lib/media/image-format";
import { cn } from "@/lib/utils/cn";
import type { RewardTier } from "@/types/rewards";

import { TierPill } from "./tier-pill";

export type OfferTileSize = "compact" | "regular";

/**
 * `true` greys the whole card (sold out); `"desktop"` greys it from md up only (Figma's desktop
 * catalogue greys rewards the user can't afford yet, the mobile one doesn't).
 */
export type OfferTileDimmed = boolean | "desktop";

/** Fades the card as one picture, so its logo and tier pill never turn see-through over the photo behind them. */
const DIM = { all: "opacity-55", desktop: "md:opacity-55" } as const;

export interface OfferCardPartner {
  name: string;
  logo: AssetSource | null;
  scene: AssetSource | null;
  /** The logo is a backend link on any host, so it skips the image optimiser host allow-list. */
  logoRemote?: boolean;
  /** Same for the scene (card picture). */
  sceneRemote?: boolean;
}

export interface OfferCardFaceProps {
  partner: OfferCardPartner;
  tier: RewardTier;
  offer: ReactNode;
  stub: ReactNode;
  note?: ReactNode;
  dimmed?: OfferTileDimmed;
  /** The Points bar in grey (#E8E8E8) instead of red: a reward the user cannot afford yet. */
  stubMuted?: boolean;
  size?: OfferTileSize;
  onClick?: () => void;
  label?: string;
  /** Serve the images as-is instead of through the Next optimiser (admin previews of arbitrary links). */
  unoptimized?: boolean;
}

/**
 * The ticket-shaped card used in the catalogue scroller, the tier pages and My wins. Purely presentational:
 * the admin reward form renders this same component for its live preview. From md up every
 * size is Figma's desktop card (233px wide in the 3-column grid: 140px scene, 55px logo, 46px stub).
 */
export function OfferCardFace({ partner, tier, offer, stub, note, dimmed = false, stubMuted = false, size = "regular", onClick, label, unoptimized }: OfferCardFaceProps) {
  const compact = size === "compact";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "group flex h-full w-full flex-col text-left transition-transform hover:-translate-y-0.5",
        "rounded-[28px] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink md:rounded-[24px]",
        dimmed && DIM[dimmed === true ? "all" : "desktop"],
      )}
    >
      <span
        className={cn(
          "relative block w-full shrink-0 overflow-hidden rounded-t-[28px] bg-charcoal md:aspect-auto md:h-[140px] md:rounded-t-[24px] dtiny:h-[115px]",
          // Short phones and desktops: a shorter scene keeps the tier list (and the first desktop row) above the nav.
          compact ? "h-16 xshort:h-12" : "aspect-[170/104]",
        )}
      >
        {partner.scene && (
          <span className={cn("absolute inset-x-0", isSvgImage(partner.scene.src) ? "inset-y-0" : "top-[-23%] h-[131.6%]")}>
            <Image
              src={partner.scene.src}
              alt=""
              fill
              sizes={compact ? "(min-width: 768px) 233px, 140px" : "(min-width: 768px) 233px, (min-width: 640px) 33vw, 50vw"}
              unoptimized={unoptimized || partner.sceneRemote}
              className={cn(isSvgImage(partner.scene.src) ? "object-cover object-[50%_85%]" : "object-fill")}
            />
          </span>
        )}
        <TierPill
          tier={tier}
          className={cn(
            "absolute md:top-3 md:left-3 md:rounded-[15px] md:px-2.5 md:py-[7px] md:text-sm md:leading-[21px]",
            compact ? "top-2 left-2" : "top-3 left-3",
          )}
        />
      </span>
      <span
        className={cn(
          "relative flex flex-1 flex-col bg-[#f4f4f4] md:min-h-[122px] md:gap-[5px] md:px-[15px] md:pt-8 md:pb-4 dtiny:min-h-[108px] dtiny:pt-7 dtiny:pb-3",
          // Figma 08: a 100px body, so every phone card is 196px tall whatever its copy.
          compact ? "min-h-[100px] gap-0.5 px-2.5 pt-6 pb-2 short:min-h-0 short:pt-5 short:pb-1.5" : "gap-1 px-3 pt-[26px] pb-3",
        )}
      >
        {partner.logo && (
          <PartnerLogoImage
            logo={partner.logo}
            unoptimized={unoptimized || partner.logoRemote}
            className={cn(
              "absolute border-4 border-white bg-white shadow-[0_2px_6px_rgb(0_0_0/0.15)]",
              "md:-top-7 md:left-3.5 md:size-[55px] md:border-[5px] md:shadow-[1.25px_2.5px_8.75px_rgb(0_0_0/0.12)]",
              compact ? "-top-[18px] left-2.5 size-9" : "-top-[22px] left-3 size-11",
            )}
          />
        )}
        <span className={cn("truncate text-base leading-[1.4] font-bold text-ink")}>
          {partner.name}
        </span>
        <span
          className={cn(
            "line-clamp-2 text-xs leading-[1.2] text-ink md:text-sm",
            compact && "xshort:line-clamp-1",
          )}
        >
          {offer}
        </span>
        {note && (
          <span className="text-xs leading-[1.4] text-muted md:text-sm">
            {note}
          </span>
        )}
      </span>
      <span
        className={cn(
          "block w-full shrink-0 rounded-b-[28px] px-3 text-center text-xs leading-[18px] font-bold tracking-[0.06em] uppercase",
          "md:rounded-b-[24px] md:px-[15px] md:py-[12.5px] md:text-sm md:leading-[21px]",
          compact ? "py-[7px] short:py-[5px]" : "py-[11px]",
          stubMuted || dimmed === true ? "bg-[#e0e0e0] text-ink" : cn("bg-brand text-white", compact && "text-[0.8125rem]", dimmed && "md:bg-[#e0e0e0] md:text-ink"),
        )}
      >
        {stub}
      </span>
    </button>
  );
}
