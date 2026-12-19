"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

import { hrefForView, VIEW_ID_PARAM, viewForRoute } from "@/constants/routes";
import type { AppView } from "@/constants/views";
import { trackCta } from "@/lib/analytics/visit";

/**
 * How a screen opened by a click comes in (Figma prototype): `push` slides it in from the right (Push left,
 * 350ms ease-out), `dissolve` fades it in (200ms ease-out). Pages reached any other way just appear.
 */
export type ScreenTransition = "push" | "dissolve";

/** The key a screen's page is known by: its view and subject. */
export function screenKey(view: AppView, id: string | undefined): string {
  return `${view}:${id ?? ""}`;
}

interface AppViewState {
  /** The screen of the current page. */
  view: AppView;
  /** Its subject (a reward, a win, a tier…), from the page's `?id=`. */
  id: string | undefined;
  /** The screen whose header and nav are shown: the not-found one while the page's subject can't be found. */
  chrome: AppView;
  /** Set by a screen while it shows that its subject (a reward, a win) can't be found. */
  setMissing: (missing: boolean) => void;
  /** Goes to a screen's page, coming in with `transition` when given. */
  open: (view: AppView, id?: string, transition?: ScreenTransition) => void;
  /** How the screen with this key should come in: set only for a page just opened with a transition. */
  entryFor: (key: string) => ScreenTransition | undefined;
  /** Goes to a screen's page in place of the current one, so Back skips it. */
  replace: (view: AppView, id?: string) => void;
  /** The previous page; `fallback` when the visit started on this one. */
  back: (fallback?: AppView) => void;
}

const AppViewContext = createContext<AppViewState | null>(null);

export function AppViewProvider({
  children,
  openingView,
}: {
  children: ReactNode;
  /**
   * Shown in place of Home when the visit opens on `/` (the campaign-ended screen once the campaign is over).
   * The first navigation drops it, so Home is still reachable from the logo, the Home tab and Back.
   */
  openingView?: AppView;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  // An address that isn't a page shows the not-found screen inside the app, header and nav included.
  const routeView = viewForRoute(pathname ?? "/") ?? "notFound";
  const [opening, setOpening] = useState(routeView === "home" ? openingView : undefined);
  const [openedAt] = useState(pathname);
  // The browser's Back or Forward moved away: the opening screen has been seen.
  if (opening && pathname !== openedAt) setOpening(undefined);
  const view = opening ?? routeView;
  const id = searchParams?.get(VIEW_ID_PARAM) ?? undefined;
  const [missing, setMissing] = useState(false);
  const chrome = missing ? "notFound" : view;
  // Pages opened in this visit: Back steps through them, then falls back rather than leaving the site.
  const depth = useRef(0);
  // The transition of the page last opened with one; cleared by any other navigation, so Back and Forward never replay it.
  const entry = useRef<{ key: string; transition: ScreenTransition } | null>(null);
  useEffect(() => {
    const clear = () => {
      entry.current = null;
    };
    window.addEventListener("popstate", clear);
    return () => window.removeEventListener("popstate", clear);
  }, []);
  const entryFor = useCallback(
    (key: string) => (entry.current?.key === key ? entry.current.transition : undefined),
    [],
  );

  /**
   * Going somewhere from the opening screen. To another page it stays up until that page is in (the address
   * change drops it), so the Home underneath never flashes; to `/` itself (the logo, Home) Home shows at once.
   */
  const leaveOpening = useCallback(
    (href: string) => {
      if (href.split("?")[0] === pathname) setOpening(undefined);
    },
    [pathname],
  );

  const open = useCallback(
    (next: AppView, nextId?: string, transition?: ScreenTransition) => {
      const href = hrefForView(next, nextId);
      leaveOpening(href);
      entry.current = transition ? { key: screenKey(next, nextId), transition } : null;
      depth.current += 1;
      router.push(href);
    },
    [router, leaveOpening],
  );

  const replace = useCallback(
    (next: AppView, nextId?: string) => {
      const href = hrefForView(next, nextId);
      leaveOpening(href);
      entry.current = null;
      router.replace(href);
    },
    [router, leaveOpening],
  );

  const back = useCallback(
    (fallback: AppView = "home") => {
      entry.current = null;
      if (depth.current > 0) {
        depth.current -= 1;
        router.back();
      } else {
        const href = hrefForView(fallback);
        leaveOpening(href);
        router.push(href);
      }
    },
    [router, leaveOpening],
  );

  const value = useMemo(
    () => ({ view, id, chrome, setMissing, open, entryFor, replace, back }),
    [view, id, chrome, open, entryFor, replace, back],
  );
  return <AppViewContext.Provider value={value}>{children}</AppViewContext.Provider>;
}

export function useAppView(): AppViewState {
  const state = useContext(AppViewContext);
  if (!state) throw new Error("useAppView must be used inside <AppViewProvider>.");
  return state;
}

export interface ViewButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  view: AppView;
  viewId?: string;
  /** How the opened screen comes in (see `ScreenTransition`). */
  transition?: ScreenTransition;
  /** The button's name in the `cta_click` event. Leave it out for a button that has an event of its own. */
  cta?: string;
  /** The partner on a partner's tile, for `cta_click`. */
  ctaPartner?: string;
}

export function ViewButton({ view, viewId, transition, cta, ctaPartner, onClick, type = "button", ...props }: ViewButtonProps) {
  const { open } = useAppView();
  return (
    <button
      type={type}
      onClick={(event) => {
        if (cta) trackCta(cta, ctaPartner);
        onClick?.(event);
        if (!event.defaultPrevented) open(view, viewId, transition);
      }}
      {...props}
    />
  );
}
