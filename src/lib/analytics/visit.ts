import { PACK_QR_MEDIUM } from "@/constants/analytics";
import type { AnalyticsEvents, CodeEntryPoint, UtmParams } from "@/types/analytics";

import { trackEvent } from "./gtag";

/** Where the visitor is and how they came, kept for the whole page load: the app never reloads between screens. */
let screen: string | undefined;
let arrived = false;
let landed = false;
let codeEntryPoint: CodeEntryPoint | undefined;

function utmParams(): UtmParams {
  const query = new URLSearchParams(window.location.search);
  const read = (name: string) => query.get(name)?.trim() || undefined;
  return { utm_source: read("utm_source"), utm_medium: read("utm_medium"), utm_campaign: read("utm_campaign") };
}

/** The screen showing now, for `source_screen`. */
export const currentScreen = (): string | undefined => screen;

/** Moves to a screen; false when it was already the one showing. */
export function enterScreen(next: string): boolean {
  if (!arrived) {
    arrived = true;
    trackPushArrival();
  }
  if (screen === next) return false;
  screen = next;
  return true;
}

/** The site was opened from one of our web pushes: their links are tagged push / notification / step ID. */
function trackPushArrival(): void {
  const utm = utmParams();
  if (utm.utm_source !== "push" || utm.utm_medium !== "notification") return;
  trackEvent("notification_open", { ...utm, step_id: utm.utm_campaign });
}

function cameFromAnotherSite(): boolean {
  try {
    return Boolean(document.referrer) && new URL(document.referrer).origin !== window.location.origin;
  } catch {
    return false;
  }
}

function entrySource(utm: UtmParams): AnalyticsEvents["landing"]["entry_source"] {
  if (utm.utm_medium?.toLowerCase() === PACK_QR_MEDIUM) return "pack_qr";
  return utm.utm_source || utm.utm_medium || utm.utm_campaign || cameFromAnotherSite() ? "other_media" : "direct";
}

/** The landing page is up. Counted once per visit to the site: coming back to it by logging out isn't an arrival. */
export function trackLanding(): void {
  const first = !arrived;
  enterScreen("landing");
  if (landed || !first) return;
  landed = true;
  const utm = utmParams();
  trackEvent("landing", { ...utm, entry_source: entrySource(utm) });
}

/** The generic click event, for buttons and links without an event of their own. */
export function trackCta(name: string, partnerName?: string): void {
  trackEvent("cta_click", { cta_name: name, source_screen: screen, partner_name: partnerName });
}

/** Called by the button that opens Enter unique code; read once by the view event that follows. */
export function setCodeEntryPoint(point: CodeEntryPoint): void {
  codeEntryPoint = point;
}

export function takeCodeEntryPoint(): CodeEntryPoint | undefined {
  const point = codeEntryPoint;
  codeEntryPoint = undefined;
  return point;
}

/** For tests: as after a fresh page load. */
export function resetVisit(): void {
  screen = undefined;
  arrived = false;
  landed = false;
  codeEntryPoint = undefined;
}
