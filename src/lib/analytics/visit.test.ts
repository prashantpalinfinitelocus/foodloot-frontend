import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { trackSessionExpired } from "./session";
import { currentScreen, enterScreen, resetVisit, setCodeEntryPoint, takeCodeEntryPoint, trackCta, trackLanding } from "./visit";

const gtag = vi.fn();
const events = () => gtag.mock.calls.filter(([command]) => command === "event").map(([, name, params]) => [name, params]);
const common = { campaign_id: "food_loot_2027", device_type: "desktop" };
const cameFrom = (url: string) => Object.defineProperty(document, "referrer", { value: url, configurable: true });

beforeEach(() => {
  resetVisit();
  gtag.mockReset();
  window.gtag = gtag;
  cameFrom("");
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  delete window.gtag;
  Reflect.deleteProperty(document, "referrer");
});

describe("landing", () => {
  it("is direct with no tags and no other site before it", () => {
    trackLanding();
    expect(events()).toEqual([["landing", { ...common, entry_source: "direct" }]]);
  });

  it("reports the pack QR and its tags", () => {
    window.history.replaceState(null, "", "/?utm_source=blinq&utm_medium=QR&utm_campaign=pack");
    trackLanding();
    expect(events()).toEqual([
      ["landing", { ...common, entry_source: "pack_qr", utm_source: "blinq", utm_medium: "QR", utm_campaign: "pack" }],
    ]);
  });

  it.each([
    ["a tagged link", "/?utm_source=instagram", ""],
    ["a link on another site", "/", "https://www.instagram.com/"],
  ])("counts %s as other media", (_name, url, referrer) => {
    window.history.replaceState(null, "", url);
    cameFrom(referrer);
    trackLanding();
    expect(events()[0]?.[1]).toMatchObject({ entry_source: "other_media" });
  });

  it.each(["http://localhost:3000/terms", "not a url"])("doesn't count %s as another site", (referrer) => {
    cameFrom(referrer.replace("http://localhost:3000", window.location.origin));
    trackLanding();
    expect(events()[0]?.[1]).toMatchObject({ entry_source: "direct" });
  });

  it("counts the arrival once, not the return to it after logging out", () => {
    trackLanding();
    enterScreen("home");
    trackLanding();
    expect(events()).toHaveLength(1);
    expect(currentScreen()).toBe("landing");
  });

  it("isn't an arrival when the visit began signed in", () => {
    enterScreen("home");
    trackLanding();
    expect(events()).toEqual([]);
  });
});

it("reports a visit that a web push opened, once", () => {
  window.history.replaceState(null, "", "/?utm_source=push&utm_medium=notification&utm_campaign=3");
  enterScreen("home");
  enterScreen("rewards");
  expect(events()).toEqual([
    ["notification_open", { ...common, step_id: "3", utm_source: "push", utm_medium: "notification", utm_campaign: "3" }],
  ]);
});

it("names the screen and the partner of a click", () => {
  enterScreen("home");
  trackCta("partner_tile", "Domino's");
  trackCta("redeem");
  expect(events()).toEqual([
    ["cta_click", { ...common, cta_name: "partner_tile", source_screen: "home", partner_name: "Domino's" }],
    ["cta_click", { ...common, cta_name: "redeem", source_screen: "home" }],
  ]);
});

it("hands the way into code entry over once", () => {
  setCodeEntryPoint("centre_button");
  expect(takeCodeEntryPoint()).toBe("centre_button");
  expect(takeCodeEntryPoint()).toBeUndefined();
});

describe("session expired", () => {
  it("names the screen it happened on, once for its two drawings", () => {
    enterScreen("my_wallet");
    trackSessionExpired();
    trackSessionExpired();
    expect(events()).toEqual([["session_expired_view", { ...common, source_screen: "my_wallet" }]]);
  });

  it("falls back on the address of a page opened afresh", () => {
    window.history.replaceState(null, "", "/wallet");
    trackSessionExpired();
    expect(events()[0]?.[1]).toMatchObject({ source_screen: "my_wallet" });
  });
});
