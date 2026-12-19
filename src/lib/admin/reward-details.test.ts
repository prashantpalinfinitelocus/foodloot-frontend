import { describe, expect, it } from "vitest";

import { missingDetail } from "./reward-details";

describe("missingDetail", () => {
  it("is nothing for a complete reward", () => {
    expect(missingDetail({ detailsComplete: true, imageUrl: "", terms: "" })).toBeUndefined();
  });
  it("names the card image first, then the terms", () => {
    expect(missingDetail({ detailsComplete: false, imageUrl: "", terms: "x" })?.short).toBe("Card image missing");
    expect(missingDetail({ detailsComplete: false, imageUrl: "https://x/y.png", terms: " " })?.short).toBe("Terms missing");
    expect(missingDetail({ detailsComplete: false, imageUrl: "https://x/y.png", terms: "t" })?.short).toBe("Details missing");
  });
});
