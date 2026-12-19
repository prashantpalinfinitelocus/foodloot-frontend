"use client";

import type { ReactNode } from "react";

import { useAppView, ViewButton } from "@/components/common/app-view";
import { BottleCap } from "@/components/common/brand/bottle-cap";
import { LegalFooter } from "@/components/common/legal-footer";
import { GiftIcon, HomeIcon } from "@/components/icons";
import { TAB_ITEMS, type NavItem } from "@/constants/navigation";
import { VIEWS, type ViewConfig } from "@/constants/views";
import { setCodeEntryPoint } from "@/lib/analytics/visit";
import { cn } from "@/lib/utils/cn";

function NavItemButton({
  item,
  icon,
  active,
  tone = "tab",
  className,
}: {
  item: NavItem;
  icon: ReactNode;
  active: boolean;
  tone?: "tab" | "primary";
  className?: string;
}) {
  return (
    <ViewButton
      view={item.view}
      onClick={item.view === "enterCode" ? () => setCodeEntryPoint("centre_button") : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex flex-col items-center gap-2 rounded-xl text-xs leading-[1.5] font-semibold tracking-[0.06em] whitespace-nowrap uppercase transition-colors",
        "focus-visible:outline-2 focus-visible:outline-ink",
        tone === "primary" ? "text-ink" : active ? "text-brand" : "text-muted hover:text-ink",
        className,
      )}
    >
      <span aria-hidden="true" data-nav-icon className="relative flex h-[17px] w-full items-end justify-center">
        {icon}
      </span>
      {item.label}
    </ViewButton>
  );
}

/**
 * Desktop "Floating nav (fixed)" from the Figma desktop page: a 427×74 white pill with the crown overlapping its
 * top, floating 40px above the 56px legal footer, which is stuck to the window's foot (16px above it in windows 960px
 * tall or less). Its margins reserve its own space at the foot of every page, so at the end of a page it covers nothing.
 */
function FloatingNav({ tab }: { tab: ViewConfig["navTab"] }) {
  return (
    <div className="pointer-events-none sticky bottom-24 z-40 mt-[66px] mb-10 hidden justify-center md:flex dlow:bottom-18 dlow:mb-4">
      <nav
        aria-label="Main"
        className="pointer-events-auto relative flex h-[74px] w-[427px] items-start justify-between rounded-[40px] border border-[#e6e6e6] bg-white px-7 pt-[14px] shadow-[0_10px_28px_rgba(0,0,0,0.14)]"
      >
        <NavItemButton
          item={TAB_ITEMS.home}
          icon={<HomeIcon className="size-[18px]" />}
          active={tab === "home"}
          className="w-[93px]"
        />
        <NavItemButton
          item={TAB_ITEMS.enterCode}
          tone="primary"
          active={tab === "enterCode"}
          className="focus-visible:outline-none"
          icon={
            <BottleCap
              withPlus
              className="absolute top-[-67px] left-1/2 h-[101px] w-[112px] max-w-none -translate-x-1/2 rounded-full transition-transform group-hover:-translate-y-0.5 group-focus-visible:ring-4 group-focus-visible:ring-ink/30 group-active:scale-95"
            />
          }
        />
        <NavItemButton
          item={TAB_ITEMS.rewards}
          icon={<GiftIcon className="size-[18px]" />}
          active={tab === "rewards"}
          className="w-[93px]"
        />
      </nav>
    </div>
  );
}

export function BottomNav() {
  const { chrome } = useAppView();
  const config = VIEWS[chrome];
  const tab = config.navTab;
  const floating = config.desktopChrome !== "minimal" ? <FloatingNav tab={tab} /> : null;

  if (config.bottomNav === false) {
    return (
      <>
        {floating}
        {/* Figma: the legal strip is always at the foot of the screen, with or without a tab bar. A page with a bar of
            its own there (Reward, Loot partner) holds it above the strip with `bottom-(--legal-strip)`. */}
        <LegalFooter className="sticky bottom-0 z-40 h-(--legal-strip) shrink-0 pb-[calc(1px+var(--safe-bottom))] sm:pt-px sm:pb-[calc(1px+var(--safe-bottom))] md:hidden" />
      </>
    );
  }

  return (
    <>
      {floating}
      <div aria-hidden="true" className="h-[calc(152px+var(--safe-bottom))] shrink-0 md:hidden" />
      {/* The grey is the legal strip's, carried under the phone's bottom edge; it follows the bar's round corners. */}
      <div className="fixed inset-x-0 bottom-0 z-40 rounded-t-[29px] bg-[#e5e5e5] pb-[var(--safe-bottom)] md:hidden">
        <nav aria-label="Main" className="rounded-t-[28px] bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
          <div className="mx-auto grid h-[4.6875rem] max-w-md grid-cols-[1fr_auto_1fr] items-start gap-4 px-3 pt-4">
            <NavItemButton
              item={TAB_ITEMS.home}
              icon={<HomeIcon className="size-[1.25rem]" />}
              active={tab === "home"}
            />

            <NavItemButton
              item={TAB_ITEMS.enterCode}
              tone="primary"
              active={tab === "enterCode"}
              className="focus-visible:outline-none"
              icon={
                <BottleCap
                  withPlus
                  className="absolute top-[-69px] left-1/2 h-[106px] w-[117px] max-w-none -translate-x-1/2 rounded-full transition-transform group-hover:-translate-y-0.5 group-focus-visible:ring-4 group-focus-visible:ring-ink/30 group-active:scale-95"
                />
              }
            />

            <NavItemButton
              item={TAB_ITEMS.rewards}
              icon={<GiftIcon className="size-[1.25rem]" />}
              active={tab === "rewards"}
            />
          </div>
        </nav>
        <LegalFooter />
      </div>
    </>
  );
}
