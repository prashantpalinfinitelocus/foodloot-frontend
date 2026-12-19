import { describe, expect, it } from "vitest";

import { safeLoginRedirect } from "./login-redirect";

describe("safeLoginRedirect", () => {
  it("accepts a signed-in page, with its query", () => {
    expect(safeLoginRedirect("/wallet")).toBe("/wallet");
    expect(safeLoginRedirect("/wallet/")).toBe("/wallet");
    expect(safeLoginRedirect("/rewards/reward?id=r1")).toBe("/rewards/reward?id=r1");
  });

  it.each(["//evil.test", "https://evil.test/wallet", "/\\evil.test", "wallet", "/", "/nope", "", null, undefined])(
    "rejects %s",
    (value) => {
      expect(safeLoginRedirect(value)).toBeNull();
    },
  );
});
