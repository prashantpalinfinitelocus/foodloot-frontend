import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { publicEnv } from "@/config/env.public";

import { clearUser, deviceType, identifyUser, setUserProperties, trackEvent } from "./gtag";

const gtag = vi.fn();

beforeEach(() => {
  gtag.mockReset();
  window.gtag = gtag;
});
afterEach(() => {
  clearUser();
  delete window.gtag;
  window.innerWidth = 1024;
});

describe("trackEvent", () => {
  it("sends one event with the campaign and the device on it", () => {
    window.innerWidth = 390;
    trackEvent("reward_sort", { sort_option: "points" });
    expect(gtag.mock.calls).toEqual([
      ["event", "reward_sort", { campaign_id: "food_loot_2027", device_type: "mobile", sort_option: "points" }],
    ]);
  });

  it("leaves out what isn't known instead of sending an empty value, but keeps zero", () => {
    trackEvent("code_validation_result", { result: "locked", tries_left: 0, valid_codes_today: undefined });
    expect(gtag.mock.calls[0]?.[2]).toEqual({
      campaign_id: "food_loot_2027",
      device_type: "desktop",
      result: "locked",
      tries_left: 0,
    });
  });

  it("keeps values within the length GA4 stores", () => {
    trackEvent("reward_search", { search_term: "a".repeat(150), results_count: 0 });
    expect(gtag.mock.calls[0]?.[2].search_term).toHaveLength(100);
  });

  it("marks the events of a debug build for DebugView", () => {
    publicEnv.analytics.debug = true;
    trackEvent("sign_up_start", {});
    publicEnv.analytics.debug = false;
    expect(gtag.mock.calls[0]?.[2]).toMatchObject({ debug_mode: true });
  });

  it("does nothing when analytics isn't set up", () => {
    delete window.gtag;
    expect(() => {
      trackEvent("sign_up_start", {});
      identifyUser("u1");
      setUserProperties({ points_balance: 1 });
    }).not.toThrow();
  });
});

it.each([
  [390, "mobile"],
  [800, "tablet"],
  [1440, "desktop"],
])("calls a %i px wide window %s", (width, device) => {
  window.innerWidth = width;
  expect(deviceType()).toBe(device);
});

describe("the user", () => {
  it("is named by the internal ID, with properties that add up", () => {
    identifyUser("user-1");
    setUserProperties({ points_balance: 20, user_region: undefined });
    setUserProperties({ user_type: "new" });
    expect(gtag.mock.calls).toEqual([
      ["set", { user_id: "user-1" }],
      ["set", "user_properties", { points_balance: 20 }],
      ["set", "user_properties", { points_balance: 20, user_type: "new" }],
    ]);
  });

  it("is forgotten on log-out", () => {
    setUserProperties({ points_balance: 20 });
    gtag.mockReset();
    clearUser();
    expect(gtag.mock.calls).toEqual([
      ["set", "user_properties", { points_balance: null }],
      ["set", { user_id: null }],
    ]);
  });

  it("isn't set without an ID", () => {
    identifyUser(undefined);
    expect(gtag).not.toHaveBeenCalled();
  });
});
