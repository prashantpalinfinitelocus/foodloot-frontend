import { afterEach, beforeEach } from "vitest";

import { clearUser } from "@/lib/analytics/gtag";
import { resetVisit } from "@/lib/analytics/visit";

/**
 * Collects the GA4 events a test causes, each as [name, parameters] without the two parameters every event has.
 * Call it once at the top of a test file.
 */
export function captureEvents() {
  let events: [name: string, params: Record<string, unknown>][] = [];
  beforeEach(() => {
    events = [];
    resetVisit();
    window.gtag = (command, name, params) => {
      if (command !== "event") return;
      const { campaign_id: _campaign, device_type: _device, ...own } = params as Record<string, unknown>;
      events.push([String(name), own]);
    };
  });
  afterEach(() => {
    clearUser();
    delete window.gtag;
  });
  return {
    all: () => events,
    named: (name: string) => events.filter(([event]) => event === name).map(([, params]) => params),
  };
}
