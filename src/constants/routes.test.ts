import { describe, expect, it } from "vitest";

import { PROTECTED_ROUTES, ROUTES, hrefForView, viewForRoute } from "./routes";

describe("app routes", () => {
  it("links each screen to its page, with its subject in ?id=", () => {
    expect(hrefForView("home")).toBe("/");
    expect(hrefForView("wallet")).toBe("/wallet");
    expect(hrefForView("howToParticipate")).toBe("/how-to-participate");
    expect(hrefForView("rewardDetail", "r 1")).toBe("/rewards/reward?id=r+1");
    expect(hrefForView("home", "daily-limit")).toBe("/?id=daily-limit");
  });

  it("reads the screen back from a page's address, ignoring a trailing slash", () => {
    expect(viewForRoute("/")).toBe("home");
    expect(viewForRoute("/wallet")).toBe("wallet");
    expect(viewForRoute("/my-wins/win/")).toBe("winDetail");
    expect(viewForRoute("/admin")).toBeUndefined();
  });

  it("protects every screen's page but the landing page", () => {
    expect(PROTECTED_ROUTES).not.toContain(ROUTES.landing);
    expect(PROTECTED_ROUTES).toEqual(expect.arrayContaining(["/wallet", "/profile", "/help", "/faqs", "/rewards", "/loot"]));
  });
});
