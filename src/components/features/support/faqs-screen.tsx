"use client";


import { LegalLink } from "@/components/common/legal-link";
import { CAMPAIGN } from "@/constants/campaign";
import { useAppData } from "@/components/common/app-data";
import { ViewButton } from "@/components/common/app-view";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { VIEWS } from "@/constants/views";
import { trackEvent } from "@/lib/analytics/gtag";
import { haptic } from "@/lib/utils/haptics";

import { DesktopPageTitle } from "./desktop-page-title";

/** The backend gives a question no ID, so its own words name it: "Where is my code?" is `where_is_my_code`. */
export const faqId = (question: string): string =>
  question.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function FaqsScreen() {
  const { faqs } = useAppData();

  return (
    <div className="flex flex-1 flex-col">
      <DesktopPageTitle title={VIEWS.faqs.title ?? "FAQs"} subtitle={VIEWS.faqs.subtitle} />
      <Container
        width="content"
        className="flex flex-1 flex-col gap-7 pt-9 pb-8 sm:py-10 md:max-w-[1168px] md:gap-[35px] md:pt-12 md:pb-0"
      >
        {faqs.length === 0 && (
          <p className="text-sm text-muted sm:text-base">
            FAQs aren&apos;t available right now. Contact us below and we&apos;ll help.
          </p>
        )}
        {faqs.map((group) => (
          <section key={group.category} aria-labelledby={`faq-${group.category}`}>
            <h2
              id={`faq-${group.category}`}
              className="text-xs leading-[1.5] font-semibold tracking-[0.06em] text-muted uppercase sm:text-sm"
            >
              {group.title}
            </h2>
            <div className="mt-3 flex flex-col gap-3 md:mt-[15px] md:gap-[15px]">
              {group.items.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-2xl border-[1.5px] border-transparent bg-[#f5f5f5] open:border-[#111111] md:rounded-[20px]"
                onToggle={(event) => {
                  if (!event.currentTarget.open) return;
                  haptic("tap");
                  trackEvent("faq_expand", { faq_id: faqId(item.question) });
                }}
                >
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-2xl p-4 text-base leading-[1.4] font-semibold md:rounded-[20px] md:p-5 text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <PlusIcon className="-m-0.5 size-6 group-open:hidden" strokeWidth={1.5} />
                    <MinusIcon className="-m-0.5 hidden size-6 group-open:block" strokeWidth={1.5} />
                  </summary>
                  <div className="grid group-open:animate-accordion-faq">
                    <p className="-mt-2 min-h-0 overflow-hidden px-4 pb-4 text-xs leading-[1.5] text-muted sm:text-sm md:-mt-2.5 md:px-5 md:pb-5">
                      {item.answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}

        <section aria-labelledby="still-stuck" className="rounded-2xl border-[1.5px] border-[#111111] p-4 sm:p-5 md:rounded-[20px]">
          <h2 id="still-stuck" className="text-base leading-[1.4] font-semibold text-[#111111]">
            Still stuck?
          </h2>
          <p className="mt-3 text-xs leading-[1.5] text-muted sm:text-sm md:mt-[15px]">
            Call or email us. Have your mobile number and the reward or code reference ready.
          </p>
          <ViewButton
            view="help"
            onClick={() => trackEvent("support_click", { support_action: "contact_us" })}
            className={buttonVariants({ variant: "secondary", fullWidth: true, className: "mt-3 h-12 rounded-2xl border border-black text-base text-black hover:border-black md:mt-[15px] md:h-[60px] md:rounded-[20px]" })}
          >
            Contact us
          </ViewButton>
        </section>

        <LegalLink
          href={CAMPAIGN.legal.termsUrl}
          className="self-start text-xs leading-[1.5] font-semibold text-[#111111] underline underline-offset-2 hover:text-brand sm:text-sm md:self-center"
        >
          Read the full T&amp;Cs
        </LegalLink>
      </Container>
    </div>
  );
}
