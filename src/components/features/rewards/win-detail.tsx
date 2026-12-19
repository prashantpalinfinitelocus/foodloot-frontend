"use client";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { ArrowLeftIcon } from "@/components/icons";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";

import { LookupLoading, WinNotFound } from "./lookup-states";
import { CopyCodeButton, RedeemLink } from "./reward-actions";
import { tierLabel } from "./tier-pill";
import { useWinLookup } from "./use-win-lookup";
import { WinTicketCard } from "./win-ticket-card";

export function WinDetail({ winId }: { winId: string | undefined }) {
  const { partnerById } = useAppData();
  const { back } = useAppView();
  const { win, searching } = useWinLookup(winId);

  if (!win) return searching ? <LookupLoading label="Finding your win" /> : <WinNotFound />;

  const partner = partnerById(win.partnerId);
  const headline = `${win.title.replace(/^Flat\s+/i, "")} ${win.subtitle}`;

  return (
    <div className="flex flex-1 flex-col">
      {/* Desktop (Figma D-13): a 560px column; the back arrow sits in the band, as the app bar has none. */}
      <div className="rounded-b-[28px] bg-charcoal pb-10 text-white short:pb-8 lg:rounded-b-[40px] md:rounded-b-[32px] md:pt-3 md:pb-10">
        <Container width="narrow" className="md:max-w-[560px] md:px-0">
          <button
            type="button"
            onClick={() => back("myWins")}
            className="group -ml-0.5 hidden size-[55px] items-center rounded-lg text-white focus-visible:outline-2 focus-visible:outline-white md:flex"
          >
            <ArrowLeftIcon className="size-6 transition-transform group-hover:-translate-x-0.5" />
            <span className="sr-only">Back</span>
          </button>
          <p className="text-xs leading-[18px] font-semibold tracking-[0.06em] text-white/80 uppercase md:mt-[15px] md:text-sm md:leading-[21px]">
            {tierLabel(win.tier)} · {partner.name}
          </p>
          <Heading
            as="h1"
            size="sm"
            className="mt-3 text-2xl leading-[1.2] tracking-[0.045em] text-white short:mt-2 short:text-xl md:mt-[15px] md:text-[28px]"
          >
            {headline}
          </Heading>
        </Container>
      </div>

      {/* Figma D-13: one centred 560px column: card, Copy code, Redeem now. The floating nav reserves the gap under it. */}
      <Container width="narrow" className="-mt-4 flex flex-1 flex-col pb-6 short:pb-4 md:mt-12 md:max-w-[560px] md:px-0 md:pb-0">
        <WinTicketCard win={win} />

        <div className="mt-5 flex flex-col gap-2 short:mt-4 md:mt-5 md:gap-2.5">
          <CopyCodeButton win={win} source="reward_detail" className="h-[60px] short:h-12" />
          <RedeemLink partnerId={win.partnerId} win={win} source="reward_detail" label="Redeem now" className="h-[60px] short:h-12" />
        </div>
      </Container>
    </div>
  );
}
