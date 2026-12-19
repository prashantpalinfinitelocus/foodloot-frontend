import { describe, expect, it } from "vitest";

import { errorSummary, validateReward, type RewardFormValues } from "./reward-validation";

const valid: RewardFormValues = {
  partnerId: "p1", name: "", tier: "feast", offerText: " ₹100 off ", subtitle: "", minimumOrder: "", faceValueInr: 100, couponsPerClaim: 1, pointsCost: 1200,
  dailyLimit: 1, monthlyLimit: 5, terms: "", imageUrl: "", regions: ["south_west", "north_east"], startsAt: "2027-01-01T00:00:00Z", endsAt: "2027-12-31T00:00:00Z", lowStockLevel: 100,
};

describe("validateReward", () => {
  it("accepts a complete reward, trims the offer and names it after the offer", () => {
    const { input, errors } = validateReward(valid);
    expect(errors).toEqual({});
    expect(input).toMatchObject({ name: "₹100 off", offerText: "₹100 off", tier: "feast", regions: ["south_west", "north_east"] });
  });

  it("collapses All India with other regions into just All India", () => {
    expect(validateReward({ ...valid, regions: ["all", "south_west"] }).input?.regions).toEqual(["all"]);
  });

  it.each([
    [{ offerText: " " }, "offerText"],
    [{ tier: "gold" }, "tier"],
    [{ pointsCost: 0 }, "pointsCost"],
    [{ regions: [] }, "regions"],
    [{ endsAt: "2026-01-01T00:00:00Z" }, "endsAt"],
    [{ dailyLimit: 0 }, "dailyLimit"],
  ])("rejects %j", (patch, field) => {
    expect(validateReward({ ...valid, ...patch }).errors).toHaveProperty(field);
  });
});

describe("validateReward card image", () => {
  it("accepts an https link or nothing, and rejects other links", () => {
    expect(validateReward({ ...valid, imageUrl: "https://cdn.example/card.jpg" }).errors).toEqual({});
    expect(validateReward({ ...valid, imageUrl: "" }).errors).toEqual({});
    expect(validateReward({ ...valid, imageUrl: "http://x/y.jpg" }).errors).toHaveProperty("imageUrl");
  });
});

describe("cost bands", () => {
  const base = { partnerId: "p", name: "n", tier: "bite", offerText: "o", subtitle: "", minimumOrder: "", faceValueInr: 100, couponsPerClaim: 1, pointsCost: 100, terms: "", imageUrl: "", regions: ["all"], startsAt: "", endsAt: "2027-12-01T00:00:00Z", lowStockLevel: 0 };
  it("words the hint and rejects a cost outside the tier's band before submit", async () => {
    const { costBandHint, validateReward } = await import("./reward-validation");
    expect(costBandHint("bite", { min: 100, max: 279 })).toBe("Bite rewards cost 100 to 279 Points");
    expect(costBandHint("loot", { min: 54600, max: 54600 })).toBe("Loot rewards cost exactly 54,600 Points");
    expect(validateReward(base, { min: 100, max: 279 }).errors.pointsCost).toBeUndefined();
    expect(validateReward({ ...base, pointsCost: 280 }, { min: 100, max: 279 }).errors.pointsCost).toBe("Bite rewards cost 100 to 279 Points.");
    expect(validateReward({ ...base, pointsCost: 50 }).errors.pointsCost).toBeUndefined();
  });
});

describe("Points cost messages and the error summary", () => {
  it("tells a zero from an empty field", () => {
    expect(validateReward({ ...valid, pointsCost: 0 }).errors.pointsCost).toBe("Points cost must be at least 1.");
    expect(validateReward({ ...valid, pointsCost: Number.NaN }).errors.pointsCost).toBe("Enter the Points cost.");
    expect(validateReward({ ...valid, dailyLimit: 0 }).errors.dailyLimit).toBe("Claims per day must be at least 1.");
  });

  it("lists problems in page order with the element to focus for each", () => {
    const { errors } = validateReward({ ...valid, offerText: " ", pointsCost: 0, regions: [] });
    const items = errorSummary(errors);
    expect(items.map((i) => i.key)).toEqual(["offerText", "regions", "pointsCost"]);
    expect(items[0]).toMatchObject({ elementId: "offer", label: "Offer" });
    expect(errorSummary({})).toEqual([]);
  });
});
