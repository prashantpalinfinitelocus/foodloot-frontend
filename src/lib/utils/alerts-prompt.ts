/** Remembers, per user and per browser, that the "Want a nudge?" alerts prompt was answered (Turn on alerts or Not now). */
const key = (mobile: string) => `fl:alerts-prompted:${mobile}`;

export function hasAnsweredAlertsPrompt(mobile: string): boolean {
  try {
    return window.localStorage.getItem(key(mobile)) === "1";
  } catch {
    return false;
  }
}

const listeners = new Set<() => void>();

/** For `useSyncExternalStore`: told when the prompt is answered in this tab. */
export function subscribeAlertsPrompt(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function rememberAlertsPrompt(mobile: string): void {
  try {
    window.localStorage.setItem(key(mobile), "1");
  } catch {
    // Storage blocked: the prompt then shows once per page load, which is the best that can be done.
  }
  listeners.forEach((listener) => listener());
}
