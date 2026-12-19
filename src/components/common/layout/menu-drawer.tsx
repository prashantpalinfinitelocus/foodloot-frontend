"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

import { logoutAction } from "@/actions/auth.actions";
import { useAppData } from "@/components/common/app-data";
import { useAppView, ViewButton } from "@/components/common/app-view";
import { Bottle } from "@/components/common/brand/bottle";
import { CocaColaLogo } from "@/components/common/brand/coca-cola-logo";
import { LegalFooter } from "@/components/common/legal-footer";
import { ChevronRightIcon, CloseIcon, MenuIcon } from "@/components/icons";
import { ANALYTICS_SCREENS } from "@/constants/analytics";
import { MENU_ITEMS } from "@/constants/navigation";
import { hrefForView } from "@/constants/routes";
import type { AppView } from "@/constants/views";
import { trackEvent } from "@/lib/analytics/gtag";
import { cn } from "@/lib/utils/cn";
import { maskMobile } from "@/lib/utils/format";

import { WalletChip } from "./wallet-chip";

/** Figma: Log out goes straight to the landing page, no interim state. */
function LogoutButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={() => trackEvent("menu_click", { menu_item: "log_out" })}
      className="text-base leading-[1.2] font-normal tracking-[0.06em] uppercase underline underline-offset-4 hover:text-brand"
    >
      Log out
    </button>
  );
}

/** Screens the desktop prototype opens the menu from with its slower 300ms dissolve. */
const SLOW_MENU_VIEWS: ReadonlySet<AppView> = new Set(["home", "rewards", "myWins"]);

const PREFETCHED: readonly AppView[] = MENU_ITEMS.map((item) => item.view);

export function MenuDrawer() {
  const { view } = useAppView();
  const router = useRouter();
  const { user, balance } = useAppData();
  const signedInAs = maskMobile(user.mobile);
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  // Going to another page (a menu item, or the browser's Back or Forward) closes the menu once that page is
  // showing, so the page underneath never flashes while the next one loads.
  const [openOn, setOpenOn] = useState(view);
  if (openOn !== view) {
    setOpenOn(view);
    if (open) setOpen(false);
  }
  /** An item for the page already showing just closes the menu; any other waits for its page. */
  const closeIfShowing = (target: AppView) => () => {
    if (target === view) setOpen(false);
  };

  // Fetch the menu's pages as it opens, so the one picked shows straight away.
  useEffect(() => {
    if (!open) return;
    for (const target of PREFETCHED) router.prefetch(hrefForView(target));
  }, [open, router]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The menu itself takes the focus: given to its close button, iPhones would draw a ring around it.
      dialog.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="-ml-3 grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white sm:-ml-2"
      >
        <MenuIcon aria-hidden="true" />
      </button>

      <dialog
        ref={ref}
        tabIndex={-1}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        // Phones: the menu fills the screen, so its backdrop is the legal strip's grey and never a gap below it.
        // Figma: the menu dissolves in over 300ms; on desktop only from Home, Rewards and My wins, 200ms elsewhere.
        className={cn(
          "m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 outline-none backdrop:bg-[#e5e5e5] open:flex open:animate-dissolve-menu backdrop:animate-dissolve-menu md:backdrop:bg-black/60 md:max-w-[460px]",
          !SLOW_MENU_VIEWS.has(view) && "md:open:animate-dissolve-tab md:backdrop:animate-dissolve-tab",
        )}
      >
        {/* The only thing that scrolls, on a screen too short for the menu. `relative` keeps its screen-reader text inside it. */}
        <div className="relative flex h-full w-full flex-col overflow-y-auto overscroll-contain bg-white text-ink *:shrink-0">
          <div className="rounded-b-[28px] bg-charcoal px-5 pt-1 pb-6 text-white sm:px-6 sm:pt-4 md:rounded-b-[32px] md:px-[23px] md:pt-16 md:pb-7 dshort:pt-12 dxxshort:pt-10 dxxxshort:pt-6">
            <div className="flex h-11 items-center gap-1 sm:h-14 sm:gap-3 md:h-[51px]">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="-ml-3 grid size-11 place-items-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white sm:-ml-2"
              >
                <CloseIcon className="size-[22px]" />
                <span className="sr-only">Close menu</span>
              </button>
              <ViewButton
                view="home"
                onClick={closeIfShowing("home")}
                className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <CocaColaLogo className="h-9 md:h-[41px]" />
                <span className="sr-only">Coca-Cola, go to Home</span>
              </ViewButton>
              <ViewButton
                view="wallet"
                onClick={closeIfShowing("wallet")}
                aria-label="Open my wallet"
                className="ml-auto rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <WalletChip balance={balance} />
              </ViewButton>
            </div>
            <p className="mt-5 text-xs leading-[1.5] font-semibold tracking-[0.06em] text-white/80 uppercase md:mt-[23px] md:text-sm">
              Signed in as
            </p>
            <p className="mt-1 text-base leading-[1.4] md:mt-[5px]">{signedInAs}</p>
          </div>

          <nav aria-label="Menu" className="px-5 pt-6 xshort:pt-4 sm:px-6 md:px-[23px] md:pt-7 dxxxshort:pt-4">
            <ul className="divide-y divide-line">
              {MENU_ITEMS.map((item) => {
                const active = view === item.view;
                return (
                  <li key={item.view}>
                    <ViewButton
                      view={item.view}
                      onClick={() => {
                        trackEvent("menu_click", { menu_item: ANALYTICS_SCREENS[item.view] });
                        if (item.view === "help") trackEvent("support_click", { support_action: "open" });
                        closeIfShowing(item.view)();
                      }}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-[71px] w-full items-center justify-between gap-4 text-left text-xl leading-6 font-bold uppercase transition-colors short:h-[60px] xshort:h-14 md:h-[83px] md:text-2xl md:leading-[29px] dshort:h-[76px] dxxshort:h-[68px] dxxxshort:h-[58px]",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                        active ? "text-brand" : "text-ink hover:text-brand",
                      )}
                    >
                      {item.label}
                      <ChevronRightIcon className="size-5 shrink-0 text-[#a3a3a3]" strokeWidth={1.5} />
                    </ViewButton>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="relative mt-auto flex items-end justify-between px-5 pt-6 pb-2 short:pt-4 sm:px-6 md:px-[23px] md:pt-10 md:pb-8 dxxxshort:pt-4 dxxxshort:pb-5">
            <form action={logoutAction} className="pb-[27px] md:pb-1">
              <LogoutButton />
            </form>
            <Bottle coverLabel={false} className="h-[100px] w-auto md:h-[115px]" />
          </div>
          {/* Desktop: the page footer stays visible beside the drawer, so the drawer has none of its own. */}
          <LegalFooter className="pb-[calc(1px+var(--safe-bottom))] md:hidden" />
        </div>
      </dialog>
    </>
  );
}
