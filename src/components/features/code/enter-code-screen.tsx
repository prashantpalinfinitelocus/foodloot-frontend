"use client";

import { UniqueCodeBanner } from "@/components/common/brand/unique-code-banner";
import { Container } from "@/components/ui/container";
import { CAMPAIGN } from "@/constants/campaign";

import { CodeEntryForm } from "./code-entry-form";

const HEADING_ID = "enter-code-heading";

export interface EnterCodeScreenProps {
  /** Guide mode ("Where's my code?"): the sample code is shown as the placeholder. */
  guide?: boolean;
}

export function EnterCodeScreen({ guide = false }: EnterCodeScreenProps) {
  return (
    // Phone (Figma E5, a 393x731 page): the label card 77px under the header, over the form. A shorter phone gives up that
    // gap first, so Submit stays above Buy now; a taller one centres the block in the room it has.
    // Desktop (Figma D-E2, 1440x900): the card beside the form, centred between the header and the floating nav.
    <div className="flex flex-1 flex-col pt-[clamp(16px,calc(100svh-654px),77px)] pb-10 tall:pt-[calc(50svh-338px)] md:justify-center md:pt-12 md:pb-0">
      <Container className="flex animate-fade-up-slow flex-col items-center gap-10 xshort:gap-6 max-md:max-w-md md:flex-row md:justify-center md:gap-8 dwide:gap-[50px]">
        {/* The label card is only a picture of where the code is printed: it doesn't respond to clicks. On desktop it is
            never taller than the room between the header and the nav. */}
        <UniqueCodeBanner className="w-[180px] shrink-0 xshort:w-[150px] tall:w-[220px] md:w-[min(41.7%,max(220px,calc((100svh-320px)*1.15)))]" />
        <div className="flex w-full min-w-0 flex-col gap-5 md:max-w-[603px] md:flex-1 md:gap-[42px]">
          <h1
            id={HEADING_ID}
            className="text-center font-display text-2xl leading-[1.2] font-bold tracking-[0.045em] text-ink uppercase md:text-[1.75rem]"
          >
            {CAMPAIGN.codeEntry.heading}
          </h1>
          {guide && (
            <p className="-mt-2 text-center md:-mt-6 text-base leading-[1.4] text-muted md:text-lg">
              {CAMPAIGN.codeEntry.guideHint}
            </p>
          )}
          <CodeEntryForm headingId={HEADING_ID} guide={guide} />
        </div>
      </Container>
    </div>
  );
}
