import { publicEnv } from "@/config/env.public";
import { ANALYTICS_CAMPAIGN_ID } from "@/constants/analytics";
import type { AnalyticsEventName, AnalyticsEvents, AnalyticsUserProperties } from "@/types/analytics";

declare global {
  interface Window {
    /** Set up by the script in the root layout, only when a GA4 or GTM ID is configured and never on /admin. */
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/** GA4 cuts longer parameter values off. */
const MAX_VALUE_LENGTH = 100;

export function deviceType(): "mobile" | "tablet" | "desktop" {
  const width = window.innerWidth;
  if (width < 768) return "mobile";
  return width < 1024 ? "tablet" : "desktop";
}

function clean(params: object): Record<string, unknown> {
  const entries = Object.entries(params).filter(([, value]) => value !== undefined && value !== "");
  return Object.fromEntries(
    entries.map(([key, value]) => [key, typeof value === "string" ? value.slice(0, MAX_VALUE_LENGTH) : value]),
  );
}

/**
 * Sends one GA4 event. Each event goes out once, through gtag(): a GTM container on the same page sees it in the
 * dataLayer too, so it must not forward these events to the same GA4 property again.
 */
export function trackEvent<Name extends AnalyticsEventName>(name: Name, params: AnalyticsEvents[Name]): void {
  if (typeof window === "undefined" || !window.gtag) return;
  const common = {
    campaign_id: ANALYTICS_CAMPAIGN_ID,
    device_type: deviceType(),
    // On the event itself: our GA4 properties ignore the settings of the page's own `config`.
    debug_mode: publicEnv.analytics.debug || undefined,
  };
  window.gtag("event", name, clean({ ...common, ...params }));
}

let userProperties: Record<string, unknown> = {};

/** The internal user ID, never the phone number. Events from here on carry it. */
export function identifyUser(id: string | undefined): void {
  if (typeof window === "undefined" || !id) return;
  window.gtag?.("set", { user_id: id });
}

export function setUserProperties(properties: AnalyticsUserProperties): void {
  if (typeof window === "undefined") return;
  userProperties = { ...userProperties, ...clean(properties) };
  window.gtag?.("set", "user_properties", userProperties);
}

/** After a log-out or an expired session: what follows isn't this user's. */
export function clearUser(): void {
  if (typeof window === "undefined") return;
  const cleared = Object.fromEntries(Object.keys(userProperties).map((key) => [key, null]));
  userProperties = {};
  window.gtag?.("set", "user_properties", cleared);
  window.gtag?.("set", { user_id: null });
}
