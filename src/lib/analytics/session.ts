import { ANALYTICS_SCREENS } from "@/constants/analytics";
import { viewForRoute } from "@/constants/routes";

import { trackEvent } from "./gtag";
import { currentScreen, enterScreen } from "./visit";

/**
 * The "You've been logged out" page is up. It is drawn twice for one expiry (by the app, then by the page that
 * replaces it), so only arriving on it counts. A page opened afresh has no earlier screen: its address names one.
 */
export function trackSessionExpired(): void {
  const view = viewForRoute(window.location.pathname);
  const from = currentScreen() ?? (view && ANALYTICS_SCREENS[view]);
  if (enterScreen("session_expired")) trackEvent("session_expired_view", { source_screen: from });
}
