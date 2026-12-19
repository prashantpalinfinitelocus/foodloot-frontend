"use client";

import { useAppData } from "@/components/common/app-data";
import { useAppView, ViewButton } from "@/components/common/app-view";
import { CocaColaLogo } from "@/components/common/brand/coca-cola-logo";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { VIEWS } from "@/constants/views";
import { cn } from "@/lib/utils/cn";

import { BackButton } from "./back-button";
import { MenuDrawer } from "./menu-drawer";
import { WalletChip } from "./wallet-chip";

function WalletButton() {
  const { balance } = useAppData();
  return (
    <ViewButton
      view="wallet"
      className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <WalletChip balance={balance} />
      <span className="sr-only">Open my wallet</span>
    </ViewButton>
  );
}

/**
 * Mobile follows each screen's `header` setting. Desktop (md and up) follows the Figma "desktop" page instead:
 * one flat 80px charcoal bar on every screen with the menu, the logo and the wallet chip (the wallet screen drops
 * the chip, Campaign ended keeps only the logo). Back links live in the page there, not in the bar.
 */
export function AppHeader() {
  const { view, chrome } = useAppView();
  const config = VIEWS[chrome];
  const minimal = config.desktopChrome === "minimal";

  const mobileHidden = config.header === "none";
  const isMenu = config.header === "menu";
  const overlay = config.header === "overlay";
  const light = config.header === "light";
  // Screens that put their own title in the dark band (wallet, win detail, tier page, FAQs…) start it 12px under a 60px bar.
  const backBar = config.header === "back" && !config.title && !config.joinedHeader;
  const mobileWallet = config.wallet !== false;
  const desktopWallet = view !== "wallet" && !minimal;

  return (
    <header
      className={cn(
        // Stays at the top while the page scrolls, on every screen and size.
        "sticky top-0 z-40 bg-charcoal text-white md:rounded-none",
        config.joinedHeader ? "-mb-px" : "rounded-b-[28px]",
        config.flushHeader && "max-sm:rounded-b-none",
        light && "max-md:rounded-none max-md:bg-white max-md:text-ink",
        // No header of its own on phones (claim, Loot claimed): a slim charcoal edge stays, which iPhones pick up to colour the status bar.
        mobileHidden && (minimal ? "max-md:hidden" : "max-md:-mb-1.5 max-md:h-1.5 max-md:rounded-none"),
        overlay && "max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:rounded-none max-md:bg-transparent",
      )}
    >
      <Container
        className={cn(
          "flex items-center gap-1 sm:h-20 sm:gap-3 md:gap-4",
          mobileHidden && "max-md:hidden",
          // Sub-pages: a 72px dark band under the device's safe area (Figma: 4 + 44 bar + 24, with the status bar not
          // built; a browser gets 12px of air instead). Tab screens keep the 60px bar.
          backBar
            ? "pt-[calc(12px+env(safe-area-inset-top))] pb-4 sm:py-0"
            : "h-15 pb-2 sm:pb-0",
        )}
      >
        {!isMenu && (
          <BackButton
            className={cn(
              "md:hidden",
              overlay && "bg-black/35 backdrop-blur-sm",
              light && "text-ink hover:bg-ink/5 focus-visible:outline-ink",
            )}
          />
        )}
        {!minimal && (
          <div className={cn(!isMenu && "max-md:hidden")}>
            <MenuDrawer />
          </div>
        )}

        <ViewButton
          view="home"
          className={cn(
            "rounded-md focus-visible:outline-2 focus-visible:outline-white",
            !isMenu && "max-md:hidden",
          )}
        >
          <CocaColaLogo className="h-[30px] sm:h-9 md:h-[37px]" />
          <span className="sr-only">Home</span>
        </ViewButton>

        {(mobileWallet || desktopWallet) && (
          <div
            className={cn(
              "ml-auto shrink-0 max-sm:-mr-1.5",
              !mobileWallet && "max-md:hidden",
              !desktopWallet && "md:hidden",
            )}
          >
            <WalletButton />
          </div>
        )}
      </Container>

      {config.title && (
        <Container className="pb-6 sm:pt-4 sm:pb-10 md:hidden">
          <Heading
            as="h1"
            size="lg"
            className="text-2xl leading-[1.2] tracking-[0.045em] text-white sm:text-4xl sm:leading-none"
          >
            {config.title}
          </Heading>
          {config.subtitle && (
            <p className="mt-1 text-xs leading-[1.5] text-white/80 sm:mt-2 sm:text-base">{config.subtitle}</p>
          )}
        </Container>
      )}
    </header>
  );
}
