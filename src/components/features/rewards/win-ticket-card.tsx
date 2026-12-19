"use client";

import Image from "next/image";

import { useAppData } from "@/components/common/app-data";
import { useAssets } from "@/components/common/assets-provider";
import { Barcode } from "@/components/common/brand/barcode";
import { LegalLink } from "@/components/common/legal-link";
import { CAMPAIGN } from "@/constants/campaign";
import { cn } from "@/lib/utils/cn";
import { formatShortDate } from "@/lib/utils/format";
import type { Win } from "@/types/rewards";


const detailLabel =
  "text-xs leading-[18px] font-semibold tracking-[0.04em] text-[#808080]/55 uppercase md:text-sm md:leading-[21px]";
// Figma 13: the value sits right under its label on phones; desktop (D-13) leaves 6px.
const detailValue = "text-sm leading-[1.4] text-black md:mt-1.5 md:text-base";

/** The white code card of one win (Figma 13 / 15b): code with the bottle and dish, barcode, validity and T&C. */
export function WinTicketCard({ win }: { win: Win }) {
  const assets = useAssets();
  const { partnerById } = useAppData();
  const partner = partnerById(win.partnerId);

  return (
    <article className="relative rounded-2xl bg-white px-6 pt-6 pb-5 short:px-5 short:pt-4 short:pb-4 shadow-[0_8px_24px_-8px_rgb(0_0_0/0.25)] md:rounded-[20px] md:px-[30px] md:pt-[30px] md:pb-[25px] md:shadow-[0_7.5px_15px_rgb(51_0_0/0.15)]">
      <div className="flex items-center justify-between gap-3 md:min-h-[122px] md:gap-[12.5px]">
        <div className="min-w-0 flex-1">
          <p className="text-xs leading-[18px] font-semibold tracking-[0.06em] text-[#a3a3a3] uppercase md:text-sm md:leading-[21px]">
            Reward code
          </p>
          <p
            className={cn(
              "mt-1 leading-[1.2] font-bold break-all text-ink md:mt-[5px] md:text-[28px]",
              win.code.length > 9 ? "text-xl short:text-lg" : "text-[1.75rem] short:text-[22px] max-[379px]:text-[22px]",
            )}
          >
            {win.code}
          </p>
        </div>
        <div aria-hidden="true" className="relative -mr-1 h-[98px] w-[115px] shrink-0 md:mr-0 short:h-[76px] short:w-[90px] md:h-[122px] md:w-36">
          {assets.bottle && (
            <Image
              src={assets.bottle.src}
              width={assets.bottle.width}
              height={assets.bottle.height}
              alt=""
              className="absolute bottom-0 left-0 z-10 h-[95px] w-auto short:h-[74px] md:h-[118px]"
            />
          )}
          {partner.food && (
            <Image
              src={partner.food.src}
              width={partner.food.width}
              height={partner.food.height}
              alt=""
              className="absolute top-0 right-0 z-0 size-[98px] object-contain short:size-[76px] md:size-[122px]"
            />
          )}
        </div>
      </div>

      <Barcode value={win.code} className="mt-4 h-16 text-ink short:mt-3 short:h-12 xshort:h-10 md:mt-5 md:h-20" />

      <dl className="mt-7 short:mt-4 md:mt-[35px]">
        <div className="border-b border-line pb-3 short:pb-2 md:pb-[15px]">
          <dt className={detailLabel}>Valid from</dt>
          <dd className={detailValue}>
            {formatShortDate(win.validFrom)} · Ref {win.ref}
          </dd>
        </div>
        <div className="border-b border-line py-3 short:py-2 md:py-[15px]">
          <dt className={detailLabel}>Valid till</dt>
          <dd className={detailValue}>{formatShortDate(win.validTill)}</dd>
        </div>
      </dl>
      {/* Figma 13 / D-13: a single "T&C apply" line. */}
      <div className="mt-3 short:mt-2.5 md:mt-[15px]">
        <LegalLink
          href={CAMPAIGN.legal.termsUrl}
          className="inline-block text-xs leading-[1.5] font-semibold text-ink underline underline-offset-4 hover:text-brand md:text-sm"
        >
          T&amp;C apply
        </LegalLink>
      </div>
    </article>
  );
}
