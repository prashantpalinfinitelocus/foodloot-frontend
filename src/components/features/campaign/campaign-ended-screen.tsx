"use client";

import Image from "next/image";

import { useAppData } from "@/components/common/app-data";
import { ViewButton } from "@/components/common/app-view";
import { CocaColaLogo } from "@/components/common/brand/coca-cola-logo";
import { buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { useAssets } from "@/components/common/assets-provider";
import { formatShortDate } from "@/lib/utils/format";

export function CampaignEndedScreen() {
  const assets = useAssets();
  const { campaign } = useAppData();

  return (
    <div className="flex flex-1 flex-col bg-white">
      {/* Desktop: the app header already shows the logo (logo-only for this screen). */}
      <header className="px-6 pt-3 sm:px-8 sm:pt-5 md:hidden">
        <CocaColaLogo tone="red" className="h-[30px] sm:h-10" />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-5 pt-[90px] pb-28 text-center md:pt-12 md:pb-[72px]">
        <div className="w-full max-w-sm animate-fade-up md:max-w-[430px]">
          <div className="mx-auto grid size-24 place-items-center rounded-full bg-surface md:size-[120px]">
            {assets.calendarCheck && (
              <Image
                src={assets.calendarCheck.src}
                width={assets.calendarCheck.width}
                height={assets.calendarCheck.height}
                alt=""
                className="size-14 md:size-[70px]"
              />
            )}
          </div>

          <Heading as="h1" size="sm" className="mt-4 md:mt-5 font-sans text-xl leading-[1.2] font-bold tracking-normal text-[#111111] uppercase sm:text-2xl">
            That&apos;s a wrap
            <br />
            on Food Loot
          </Heading>
          <p className="mt-1 text-xs leading-[1.5] text-muted sm:text-sm">
            Code entry and new claims closed on {formatShortDate(campaign.validTill)}. Your claimed rewards still
            work until they expire.
          </p>

          <ViewButton
            view="myWins"
            cta="open_my_wins"
            className={buttonVariants({ size: "lg", fullWidth: true, className: "mt-6 h-15 md:mx-auto md:mt-[30px] md:w-[360px]" })}
          >
            Open my wins
          </ViewButton>
        </div>
      </main>
    </div>
  );
}
