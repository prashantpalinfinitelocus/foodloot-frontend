import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { clearUser } from "./gtag";
import { pushOptIn, trackedOptIn } from "./push";

const gtag = vi.fn();
const events = () => gtag.mock.calls.filter(([command]) => command === "event").map(([, name, params]) => [name, params.result]);
const permission = (value: NotificationPermission) => vi.stubGlobal("Notification", { permission: value });

beforeEach(() => {
  gtag.mockReset();
  window.gtag = gtag;
});
afterEach(() => {
  clearUser();
  vi.unstubAllGlobals();
  delete window.gtag;
});

it.each([
  ["granted", "allowed"],
  ["denied", "blocked"],
  ["default", "dismissed"],
] as const)("reports the prompt answered with %s as %s", async (answer, result) => {
  permission("default");
  await trackedOptIn(async () => {
    permission(answer);
    return "done";
  });
  expect(events()).toEqual([["notification_opt_in_click", undefined], ["notification_opt_in_result", result]]);
});

it("reports only the tap when the browser had nothing to ask", async () => {
  permission("granted");
  await trackedOptIn(async () => "done");
  expect(events()).toEqual([["notification_opt_in_click", undefined]]);
});

it("reports no answer on a device without push", async () => {
  permission("default");
  await trackedOptIn(async () => "unsupported");
  expect(events()).toHaveLength(1);
});

it.each([
  ["granted", "allowed"],
  ["denied", "blocked"],
  ["default", "not_asked"],
] as const)("reads a %s permission as %s", (value, optIn) => {
  permission(value);
  expect(pushOptIn()).toBe(optIn);
});

it("knows nothing about push where the browser has none", () => {
  vi.stubGlobal("Notification", undefined);
  expect(pushOptIn()).toBeUndefined();
});
