import type { AnalyticsEvents, AnalyticsUserProperties } from "@/types/analytics";

import { setUserProperties, trackEvent } from "./gtag";

const permission = (): NotificationPermission | undefined =>
  typeof Notification === "undefined" ? undefined : Notification.permission;

export function pushOptIn(): AnalyticsUserProperties["push_opt_in"] {
  const state = permission();
  if (state === undefined) return undefined;
  return state === "granted" ? "allowed" : state === "denied" ? "blocked" : "not_asked";
}

/**
 * Tracks "Turn on alerts" around `enable`, which asks for the permission. The answer is only reported when the browser
 * really asked: with alerts already allowed or blocked, or no push on this device, it shows no prompt to answer.
 */
export async function trackedOptIn(enable: () => Promise<string>): Promise<void> {
  trackEvent("notification_opt_in_click", {});
  const asks = permission() === "default";
  const outcome = await enable();
  if (!asks || outcome === "unsupported") return;
  const answers: Record<NotificationPermission, AnalyticsEvents["notification_opt_in_result"]["result"]> = {
    granted: "allowed",
    denied: "blocked",
    default: "dismissed",
  };
  setUserProperties({ push_opt_in: pushOptIn() });
  trackEvent("notification_opt_in_result", { result: answers[permission() ?? "default"] });
}
