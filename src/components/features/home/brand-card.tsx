import { PartnerLogoImage } from "@/components/common/brand/partner-logo-image";
import { ViewButton } from "@/components/common/app-view";
import type { FeaturedBrand } from "@/constants/campaign";
import { cn } from "@/lib/utils/cn";

export interface BrandCardProps {
  brand: FeaturedBrand;
  className?: string;
}

export function BrandCard({ brand, className }: BrandCardProps) {
  const offers = `${brand.offerCount} ${brand.offerCount === 1 ? "offer" : "offers"}`;

  return (
    <ViewButton
      view="rewards"
      viewId={brand.id}
      transition="dissolve"
      cta="partner_tile"
      ctaPartner={brand.name}
      aria-label={`${brand.name}, ${offers}`}
      className={cn(
        // h-full + the white panel's flex-1: every tile in the row matches the tallest, so names on 1 or 2 lines line up.
        "flex h-full w-full flex-col items-center gap-1.5 rounded-[21px] bg-[#e6e6e6] p-1.5 pb-[9px] text-center tall:rounded-3xl tall:p-2 tall:pb-2.5",
        "md:gap-[7.5px] md:rounded-[26px] md:p-[7.5px] md:pb-[11px]",
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink",
        className,
      )}
    >
      <span className="flex min-h-[78px] w-full flex-1 flex-col items-center gap-[7px] rounded-xl bg-white pt-[5px] pb-1.5 tall:min-h-24 tall:pt-2 sm:min-h-24 sm:pt-2 md:min-h-[97px] md:gap-[9px] md:rounded-[15px]">
        {brand.logo ? (
          <PartnerLogoImage
            logo={brand.logo}
            unoptimized={brand.logoRemote}
            className="size-[42px] tall:size-12 sm:size-12 md:size-[52px]"
          />
        ) : (
          <span
            aria-hidden="true"
            data-testid="brand-initial"
            style={{ backgroundColor: brand.brandColor || undefined }}
            className="grid size-[42px] place-items-center rounded-full bg-charcoal text-lg font-bold text-white tall:size-12 sm:size-12 md:size-[52px]"
          >
            {brand.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        {/* A name wraps onto a second line in a narrow tile (QA B-31: full names), then ends in an ellipsis, so one long
            name can't stretch its tile, or the row inside the desktop Loot card. Screen readers get the full name. */}
        <span
          title={brand.name}
          className="line-clamp-2 w-full min-w-0 px-1 text-xs leading-[1.4] font-bold break-words text-ink max-[379px]:text-[11px] tall:text-sm sm:text-sm"
        >
          {brand.name}
        </span>
      </span>
      <span className="text-xs leading-[1.5] text-muted tall:text-sm sm:text-sm">{offers}</span>
    </ViewButton>
  );
}
