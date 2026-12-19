"use client";

import { useEffect, useId, useState } from "react";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Sheet } from "@/components/ui/sheet";
import { useTrackOnce } from "@/hooks/use-track-once";
import { trackEvent } from "@/lib/analytics/gtag";
import { trackedOptIn } from "@/lib/analytics/push";
import { enablePush } from "@/lib/push/client";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";

import { LookupLoading, WinNotFound } from "./lookup-states";
import { CopyCodeButton, RedeemLink } from "./reward-actions";
import { RewardTicket } from "./reward-ticket";
import { useWinLookup } from "./use-win-lookup";

export function ClaimScreen({ winId }: { winId: string | undefined }) {
  const { alertsPrompted, setAlertsPrompted } = useAppData();
  const { open } = useAppView();
  const alertsHeadingId = useId();
  const [printed, setPrinted] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const { win, searching } = useWinLookup(winId);

  useEffect(() => {
    if (!printed || alertsPrompted) return;
    const timer = window.setTimeout(() => setAlertsOpen(true), 900);
    return () => window.clearTimeout(timer);
  }, [printed, alertsPrompted]);

  useTrackOnce(alertsOpen ? "open" : null, () => trackEvent("notification_prompt_view", {}));

  const closeAlerts = () => {
    setAlertsOpen(false);
    setAlertsPrompted();
  };

  if (!win) return searching ? <LookupLoading label="Finding your reward" /> : <WinNotFound />;

  return (
    // --tz: how much the ticket is scaled down to fit shorter screens (1 at Figma's frame sizes, 393x731 and
    // 1440x1129). From 1060px tall on desktop the buttons move beside the ticket, so it can stay bigger; below 960px
    // it shrinks with the window, keeping its foot about 30px above the floating nav.
    <div
      className={cn(
        "flex flex-1 flex-col [--tz:1] short:[--tz:.9] xshort:[--tz:.84]",
        "dlow:[--tz:.92] dxshort:[--tz:.87] dxxshort:[--tz:.75] dxxxshort:[--tz:.69] dtiny:[--tz:.6]",
      )}
    >
      {/* Figma 10 / 11: 136px charcoal header, title 58px down; the printer overlaps it by 34px.
          Desktop D-10 / D-11: a 70px band under the app bar, the printer starts where it ends. */}
      <div className="rounded-b-[28px] bg-charcoal pt-[58px] pb-[49px] text-white md:rounded-b-[32px] md:pt-3 md:pb-6">
        <Container width="narrow" className="px-5 md:max-w-[491px] md:px-0 dclaim:max-w-[calc(491px*var(--tz)+280px)]">
          <Heading
            as="h1"
            size="md"
            className="text-2xl leading-[1.2] font-bold tracking-[0.045em] text-white sm:text-3xl md:text-[28px]"
          >
            {printed ? "It's all yours" : "Printing your reward"}
          </Heading>
        </Container>
      </div>

      <div
        className={cn(
          "mx-auto -mt-[34px] w-full max-w-md flex-1 px-[14px] md:mt-0 md:max-w-[491px] md:px-0",
          "dclaim:grid dclaim:max-w-[calc(491px*var(--tz)+280px)] dclaim:grid-cols-[calc(491px*var(--tz))_240px] dclaim:content-start dclaim:items-center dclaim:gap-x-10",
        )}
      >
        {/* zoom scales the whole ticket; its width is set so it shrinks too (a zoomed box keeps its parent's width). */}
        <div className="mx-auto w-[calc(100%*var(--tz))] [zoom:var(--tz)] md:w-[491px]">
          <RewardTicket
            win={win}
            status={printed ? "done" : "printing"}
            onDone={() => open("myWins")}
            onPrinted={() => {
              setPrinted(true);
              haptic("success");
            }}
          />
        </div>

        {printed && (
          // Desktop: Figma's printing → done step is a 300ms Smart animate.
          <div className="mt-[30px] grid animate-fade-up grid-cols-2 gap-2.5 px-1.5 pb-6 short:mt-4 md:mt-[59px] md:animate-[fade-up_300ms_ease-out_both] md:gap-[13px] md:px-0 md:pb-0 dclaim:mt-0 dclaim:grid-cols-1">
            <CopyCodeButton win={win} source="claim_success" className="h-[60px] text-base" />
            <RedeemLink partnerId={win.partnerId} win={win} source="claim_success" label="Redeem now" className="h-[60px] text-base" />
          </div>
        )}
      </div>

      {/* Figma 11b (phone): a sheet with 20px padding (30px under "Not now") and 20px between its parts.
          Desktop D-11b: a 480px card 275px from the top (centred when the window is too short; smaller on short
          windows, see POPUP_SCALE) that moves in from the top over the page, 300ms ease-out. */}
      <Sheet
        open={alertsOpen}
        onClose={closeAlerts}
        labelledBy={alertsHeadingId}
        dialogClassName="md:mt-[min(275px,max(24px,calc((100dvh-351px*var(--pz))/2)))]"
        handleClassName="mb-5 h-[5px] rounded-[2px] bg-[#a3a3a3]"
        className="pt-5 pb-[calc(30px+var(--safe-bottom))] sm:pb-6 md:animate-none md:rounded-[24px] md:px-[23px] md:pt-[23px] md:pb-8 md:transition-transform md:duration-300 md:ease-out md:starting:-translate-y-[100vh]"
      >
        <div className="flex flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-surface text-4xl font-black text-brand md:size-[74px] md:rounded-[18px] md:text-[40px]">
            !
          </span>
          <h2 id={alertsHeadingId} className="mt-4 text-xl leading-[1.2] font-bold text-ink uppercase md:mt-[18px] md:text-2xl">
            Want a nudge?
          </h2>
          <p className="mt-1 max-w-xs text-xs leading-[1.4] text-muted md:max-w-[383px] md:text-sm md:leading-[1.4]">
            We&apos;ll tell you when a reward unlocks or a sold-out reward is back.
          </p>
          <Button
            size="lg"
            fullWidth
            className="mt-5 h-[60px] tracking-[0.02em] md:mt-[23px]"
            onClick={async () => {
              await trackedOptIn(enablePush);
              closeAlerts();
            }}
          >
            Turn on alerts
          </Button>
          <Button
            variant="ghost"
            size="lg"
            fullWidth
            className="mt-5 h-[22px] font-normal normal-case tracking-normal md:mt-[23px] md:h-[25px]"
            onClick={closeAlerts}
          >
            Not now
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
