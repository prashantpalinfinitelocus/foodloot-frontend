"use client";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { CAMPAIGN } from "@/constants/campaign";

export interface DailyLimitSheetProps {
  open: boolean;
  onClose: () => void;
}

/** The Home view id that opens the sheet (Figma E4: "bottom sheet on Home"). */
export const DAILY_LIMIT_NOTICE = "daily-limit";

const HEADING_ID = "daily-limit-heading";

export function DailyLimitSheet({ open, onClose }: DailyLimitSheetProps) {
  const copy = CAMPAIGN.codeEntry.dailyLimitSheet;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      labelledBy={HEADING_ID}
      // Desktop (Figma "desktop" E4): a 480px card 299px from the top, centred when the window is too short for that.
      dialogClassName="md:mt-[min(299px,max(24px,calc((100dvh-294px*var(--pz))/2)))]"
      className="md:rounded-3xl md:px-[23px] md:pt-[23px] md:pb-8"
    >
      <div className="flex flex-col items-center gap-5 px-2.5 pt-1 text-center md:px-6 md:pt-0">
        <div className="flex flex-col items-center gap-4 md:gap-[18px]">
          <span
            aria-hidden="true"
            className="grid size-16 place-items-center rounded-2xl bg-[#f4f4f4] text-[2.5rem] leading-none font-bold text-brand md:size-[74px] md:rounded-[18px] md:text-[3.25rem]"
          >
            !
          </span>
          <div className="flex flex-col gap-1">
            <h2 id={HEADING_ID} className="text-xl leading-[1.2] font-bold text-ink uppercase md:text-base">
              {copy.title}
            </h2>
            <p className="text-sm leading-[1.4] text-muted">{copy.body}</p>
          </div>
        </div>
      </div>
      <Button
        size="lg"
        fullWidth
        onClick={onClose}
        className="mt-5 h-[60px] rounded-2xl md:mt-[23px] text-base tracking-[0.06em] shadow-[0_5px_0_0_#6e0005]"
      >
        {copy.action}
      </Button>
    </Sheet>
  );
}
