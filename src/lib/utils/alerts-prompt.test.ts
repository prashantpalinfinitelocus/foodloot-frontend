import { beforeEach, describe, expect, it } from "vitest";

import { hasAnsweredAlertsPrompt, rememberAlertsPrompt } from "./alerts-prompt";

describe("alerts prompt memory", () => {
  beforeEach(() => window.localStorage.clear());

  it("is per user", () => {
    expect(hasAnsweredAlertsPrompt("9999222200")).toBe(false);
    rememberAlertsPrompt("9999222200");
    expect(hasAnsweredAlertsPrompt("9999222200")).toBe(true);
    expect(hasAnsweredAlertsPrompt("9999222201")).toBe(false);
  });
});
