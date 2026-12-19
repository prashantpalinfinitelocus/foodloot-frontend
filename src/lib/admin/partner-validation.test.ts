import { describe, expect, it } from "vitest";

import { validatePartner } from "./partner-validation";

describe("order link", () => {
  const base = { name: "Pizza", slug: "", logoUrl: "", brandColor: "", showLowStock: false, active: true };
  it("is optional and must be https", () => {
    expect(validatePartner({ ...base, orderUrl: "" }).errors.orderUrl).toBeUndefined();
    expect(validatePartner({ ...base, orderUrl: "https://order.pizza/x" }).input?.orderUrl).toBe("https://order.pizza/x");
    expect(validatePartner({ ...base, orderUrl: "http://order.pizza" }).errors.orderUrl).toMatch(/https/);
  });
});
