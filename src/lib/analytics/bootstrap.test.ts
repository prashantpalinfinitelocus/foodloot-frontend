import { afterEach, describe, expect, it } from "vitest";

import { analyticsBootstrap } from "./bootstrap";

const ids = (over: Partial<Parameters<typeof analyticsBootstrap>[0]> = {}) => ({ gaMeasurementId: "", gtmId: "", ...over });
const run = (script: string) => window.eval(script);
const sources = () => [...document.head.querySelectorAll("script")].map((script) => script.src);
const sent = () => (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));

afterEach(() => {
  document.head.innerHTML = "";
  delete window.gtag;
  delete window.dataLayer;
  window.history.replaceState(null, "", "/");
});

describe("analyticsBootstrap", () => {
  it("is empty without an ID, or with something that isn't one", () => {
    expect(analyticsBootstrap(ids())).toBe("");
    expect(analyticsBootstrap(ids({ gaMeasurementId: `G-1");alert(1)//`, gtmId: "GTM-a b" }))).toBe("");
  });

  it("starts GA4 once, with its own page views left on", () => {
    run(analyticsBootstrap(ids({ gaMeasurementId: "G-TEST1" })));
    expect(sources()).toEqual(["https://www.googletagmanager.com/gtag/js?id=G-TEST1"]);
    expect(sent()).toEqual([
      ["js", expect.any(Date)],
      ["config", "G-TEST1"],
    ]);
  });

  it("adds the GTM container when there is one", () => {
    run(analyticsBootstrap(ids({ gtmId: "GTM-TEST1" })));
    expect(sources()).toEqual(["https://www.googletagmanager.com/gtm.js?id=GTM-TEST1"]);
    expect(window.dataLayer).toContainEqual({ "gtm.start": expect.any(Number), event: "gtm.js" });
  });

  it("stays off the admin pages", () => {
    window.history.replaceState(null, "", "/admin/users");
    run(analyticsBootstrap(ids({ gaMeasurementId: "G-TEST1" })));
    expect(sources()).toEqual([]);
    expect(window.gtag).toBeUndefined();
  });
});
