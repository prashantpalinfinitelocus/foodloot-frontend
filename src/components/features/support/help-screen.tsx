import Image from "next/image";

import { useState, type ReactNode } from "react";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { useAssets } from "@/components/common/assets-provider";
import { ChevronRightIcon, CopyButtonIcon } from "@/components/icons";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { COPY_FAILED_MESSAGE } from "@/components/features/rewards/reward-actions";
import { Toast, useToast } from "@/components/ui/toast";
import type { Asset } from "@/constants/assets";
import { SUPPORT } from "@/constants/support";
import { trackEvent } from "@/lib/analytics/gtag";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";

function Row({
  icon,
  title,
  primary,
  lines,
  action,
}: {
  icon: Asset;
  title: string;
  primary: ReactNode;
  lines: readonly string[];
  action: ReactNode;
}) {
  return (
    // Desktop: one of three cards in a row, the action as a labelled pill under the text.
    <li className="flex items-center gap-4 md:flex-col md:items-start md:gap-5 md:rounded-[24px] md:bg-surface md:p-7">
      <span className="grid size-16 shrink-0 place-items-center rounded-full bg-surface text-brand md:bg-white">
        {icon && <Image src={icon.src} alt="" width={icon.width} height={icon.height} className="object-contain" />}
      </span>
      <div className="min-w-0 flex-1 md:w-full">
        <h2 className="text-base leading-[1.4] font-bold text-ink uppercase">{title}</h2>
        <p className="mt-0.5 text-xs leading-[1.5] font-semibold text-ink sm:text-sm">{primary}</p>
        <div className="mt-1">
          {lines.map((line) => (
            <p key={line} className="text-xs leading-[1.5] text-muted sm:text-sm">
              {line}
            </p>
          ))}
        </div>
      </div>
      {action}
    </li>
  );
}

const iconButton = cn(
  "grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-ink",
  "md:flex md:h-[39px] md:w-auto md:gap-2 md:border md:border-[#e6e6e6] md:bg-white md:pr-4 md:pl-3.5 md:text-sm md:leading-[1.2] md:font-bold md:tracking-[0.02em] md:text-charcoal md:hover:border-ink",
);

/** The pill's visible label on desktop; the button keeps its fuller accessible name. */
function PillLabel({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="hidden md:inline">
      {children}
    </span>
  );
}

export function HelpScreen() {
  const { open } = useAppView();
  const { support } = useAppData().campaign;
  const icons = useAssets().support;
  const toast = useToast();
  const [copyFailed, setCopyFailed] = useState(false);

  const copy = async (text: string, confirmation: string) => {
    try {
      await navigator.clipboard.writeText(text);
      haptic("tap");
      setCopyFailed(false);
      toast.show(confirmation);
    } catch {
      // Clipboard blocked (insecure context, denied permission): say so, as the reward screen does (QA B5-02).
      setCopyFailed(true);
      toast.show(COPY_FAILED_MESSAGE);
    }
  };

  return (
    <Container width="content" className="flex-1 pt-[5px] pb-10 md:max-w-[1168px] md:pt-12 md:pb-0">
      <Heading as="h1" size="md" className="leading-[1.2] tracking-[0.045em] text-brand md:text-[28px]">
        Need help?
      </Heading>

      <ul className="mt-6 flex flex-col gap-7 md:mt-8 md:grid md:grid-cols-3 md:gap-5">
        <Row
          icon={icons.phone}
          title="Call us"
          primary={
            <a href={`tel:${support.phoneDial}`} className="hover:underline">
              {support.phone} ({SUPPORT.phone.note})
            </a>
          }
          lines={SUPPORT.phone.hours}
          action={
            <button
              type="button"
              aria-label="Copy phone number"
              className={iconButton}
              onClick={() => {
                trackEvent("support_click", { support_action: "copy_number" });
                void copy(support.phone, "Number copied");
              }}
            >
              <CopyButtonIcon />
              <PillLabel>Copy number</PillLabel>
            </button>
          }
        />
        <Row
          icon={icons.mail}
          title="Email us"
          primary={
            <a href={`mailto:${support.email}`} className="break-all hover:underline">
              {support.email}
            </a>
          }
          lines={[SUPPORT.email.note]}
          action={
            <button
              type="button"
              aria-label="Copy email address"
              className={iconButton}
              onClick={() => {
                trackEvent("support_click", { support_action: "copy_email" });
                void copy(support.email, "Email copied");
              }}
            >
              <CopyButtonIcon />
              <PillLabel>Copy email</PillLabel>
            </button>
          }
        />
        <Row
          icon={icons.help}
          title="FAQs"
          primary="Quick answers"
          lines={["Codes, Points, rewards"]}
          action={
            <button type="button" aria-label="Open FAQs" className={cn(iconButton, "md:gap-1 md:pr-3 md:pl-3.5")} onClick={() => open("faqs")}>
              {/* Figma draws this arrow as a "→" character (bold, 20px), so it's text: sharp at any density. */}
              <span aria-hidden="true" className="text-xl leading-6 font-bold text-ink md:hidden">
                →
              </span>
              <PillLabel>Read FAQs</PillLabel>
              <ChevronRightIcon className="hidden size-4 md:block" strokeWidth={2.5} />
            </button>
          }
        />
      </ul>

      {/* Desktop: a 420px toast just above the floating nav. */}
      <Toast message={toast.message} tone={copyFailed ? "error" : "success"} className="md:bottom-[229px] md:[&>p]:max-w-[420px] md:[&>p]:rounded-[18px]" />
    </Container>
  );
}
