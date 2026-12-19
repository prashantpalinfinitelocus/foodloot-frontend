import Image from "next/image";

import { PartnerLogoImage } from "@/components/common/brand/partner-logo-image";
import { useAppData } from "@/components/common/app-data";
import { Barcode } from "@/components/common/brand/barcode";
import { CocaColaLogo } from "@/components/common/brand/coca-cola-logo";
import { formatNumber, formatShortDate } from "@/lib/utils/format";
import type { Win } from "@/types/rewards";

import { TierPill } from "./tier-pill";

export interface RewardTicketProps {
  win: Win;
  status: "printing" | "done";
  onPrinted?: () => void;
  /** Makes the "Done" label in the printer header a button that closes the screen. */
  onDone?: () => void;
}

export function RewardTicket({ win, status, onPrinted, onDone }: RewardTicketProps) {
  const { partnerById } = useAppData();
  const partner = partnerById(win.partnerId);

  return (
    // Desktop sizes from Figma D-10 / D-11 (4328:10379): a 456×58 printer over a 416px ticket in a 491px column.
    <div className="relative">
      <div className="relative z-10 flex h-[46px] items-center justify-between rounded-2xl bg-brand pr-2.5 pl-4 shadow-[0_8px_0_0_#000] md:mx-[18px] md:h-[58px] md:rounded-[20px] md:pr-[34px] md:pl-5 md:shadow-[0_10px_0_0_#000]">
        <CocaColaLogo className="h-[21px] w-auto md:h-[27px]" />
        {status === "done" && onDone ? (
          <button
            type="button"
            onClick={onDone}
            // Figma 11 / D-11: plain "Done" text in the printer, white at 80%, no outline.
            className="rounded-md px-1 text-xs leading-[1.5] font-semibold tracking-[0.06em] text-white/80 uppercase hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:text-sm"
          >
            Done
          </button>
        ) : (
          <span
            aria-live="polite"
            className="text-xs leading-[1.5] font-semibold tracking-[0.06em] text-white/80 uppercase md:text-sm"
          >
            {status === "printing" ? "Printing" : "Done"}
          </span>
        )}
      </div>

      <div className="-mt-[22px] overflow-hidden px-4 pb-6 md:-mt-[28px] md:px-[38px]">
        {/* The shadow sits on a wrapper so it follows the notched outline instead of being cut by the mask. */}
        <div className="drop-shadow-[0_6px_18px_rgb(0_0_0/0.14)] md:drop-shadow-[0_7.5px_22.5px_rgb(0_0_0/0.14)]">
        {/* Figma 10-11 / D-10-11: real notches cut into both edges (radius 9px every 22px, centred 2px outside;
            desktop 11px every 27.5px), so the page shows through them over the paper and the food photo alike. Each
            edge's pattern spans the full width and the two are intersected: half-width tiles left a 1px sliver at the edge. */}
        <article
          onAnimationEnd={onPrinted}
          aria-label={`${partner.name} reward ${win.code}`}
          className="[mask:radial-gradient(circle_at_-2px_50%,transparent_9px,#000_9.5px)_0_0/100%_22px_repeat-y_intersect,radial-gradient(circle_at_calc(100%_+_2px)_50%,transparent_9px,#000_9.5px)_0_0/100%_22px_repeat-y_intersect] md:[mask:radial-gradient(circle_at_-2px_50%,transparent_11px,#000_11.5px)_0_0/100%_27.5px_repeat-y_intersect,radial-gradient(circle_at_calc(100%_+_2px)_50%,transparent_11px,#000_11.5px)_0_0/100%_27.5px_repeat-y_intersect] relative animate-ticket-print overflow-hidden bg-white px-6 pt-12 pb-0.5 md:px-[30px] md:pt-[60px] md:pb-4"
        >

          <div className="flex items-center gap-3 md:gap-[15px]">
            {partner.logo && (
              <PartnerLogoImage
                logo={partner.logo}
                unoptimized={partner.logoRemote}
                className="size-10 shrink-0 bg-white shadow-sm md:size-[50px] md:shadow-[1.25px_2.5px_8.75px_rgb(0_0_0/0.12)]"
              />
            )}
            <p className="flex-1 truncate text-xl leading-[1.2] font-bold text-ink md:text-2xl">{partner.name}</p>
            <TierPill
              tier={win.tier}
              tone="soft"
              className="md:rounded-[15px] md:px-[7.5px] md:py-[5px] md:text-sm md:leading-[21px]"
            />
          </div>

          <div className="relative mt-5 flex min-h-[104px] flex-col justify-center pr-[77px] md:mt-[25px] md:min-h-[130px] md:pr-[148px]">
            <p className="text-2xl leading-[1.2] font-bold text-ink md:text-[28px]">{win.title}</p>
            <p className="mt-2 text-base leading-[1.4] font-semibold text-ink md:mt-2.5">{win.subtitle}</p>
            {partner.food && (
              <Image
                src={partner.food.src}
                width={partner.food.width}
                height={partner.food.height}
                alt=""
                // Figma 10-11 / D-10-11: the photo (132px on phones, 10% under the frame) runs 46px (desktop 67px) past the ticket's right edge, which
                // clips it, and sits 6px (desktop 8px) above the middle of the offer row.
                className="absolute top-[calc(50%-6px)] -right-[70px] size-[132px] -translate-y-1/2 rotate-[8deg] object-contain md:top-[calc(50%-8px)] md:-right-[97px] md:size-[184px]"
              />
            )}
          </div>

          <hr className="-mx-6 my-[22px] border-t-[1.5px] border-dashed border-[#a3a3a3] md:-mx-[30px] md:my-[27.5px] md:border-t-[1.875px]" />

          <p className="text-xs leading-[18px] font-semibold tracking-[0.06em] text-muted uppercase md:text-sm md:leading-[21px]">
            Your code
          </p>
          <p className="mt-1 text-[1.75rem] leading-[1.2] font-bold break-all text-ink">{win.code}</p>
          <Barcode value={win.code} className="mt-4 h-[46px] text-ink md:mt-5 md:h-[58px]" />

          <div className="mt-4 flex min-h-16 items-center justify-between gap-3 md:mt-5 md:min-h-[76px] md:gap-[15px]">
            <p className="text-xs leading-[18px] font-semibold text-ink md:text-sm md:leading-[21px]">
              Valid till {formatShortDate(win.validTill)}
            </p>
            {win.pointsPaid > 0 && (
              <p className="-rotate-6 rounded-lg border-2 border-brand px-2.5 py-1.5 text-center text-xs leading-[18px] font-bold tracking-[0.06em] text-brand uppercase md:rotate-[5deg] md:rounded-[10px] md:border-[2.5px] md:px-[12.5px] md:py-[7.5px] md:text-sm md:leading-[21px]">
                Paid
                <br />
                {formatNumber(win.pointsPaid)} Points
              </p>
            )}
          </div>
        </article>
        </div>
      </div>
    </div>
  );
}
