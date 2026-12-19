import { useMemo, useSyncExternalStore } from "react";
import { vi } from "vitest";

/**
 * The app router components get under Vitest. It really moves jsdom's address (push, replace, back), and the
 * route hooks below follow it, so a test sees the page change just as the app does. Tests can assert on its calls.
 */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

export const testRouter = {
  push: vi.fn((href: string) => {
    window.history.pushState(null, "", href);
    notify();
  }),
  replace: vi.fn((href: string) => {
    window.history.replaceState(null, "", href);
    notify();
  }),
  back: vi.fn(() => window.history.back()),
  forward: vi.fn(() => window.history.forward()),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

/** Opens a test on a page, as if the visitor had typed its address. */
export function visit(href: string) {
  window.history.replaceState(null, "", href);
  notify();
}

export function useTestPathname(): string {
  return useSyncExternalStore(subscribe, () => window.location.pathname, () => "/");
}

export function useTestSearchParams(): URLSearchParams {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  return useMemo(() => new URLSearchParams(search), [search]);
}
