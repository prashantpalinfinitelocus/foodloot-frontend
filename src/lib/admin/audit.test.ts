import { describe, expect, it } from "vitest";

import type { AuditEntry } from "@/types/admin";

import { actionLabel, describeChanges } from "./audit";

const entry = (action: string, metadata: Record<string, unknown>): AuditEntry => ({
  id: "1",
  actorEmail: "a@b.c",
  action,
  entityType: "reward",
  entityId: "r1",
  metadata,
  createdAt: "2026-12-14T05:00:00Z",
});

describe("audit log wording", () => {
  it("names known actions and shows an unknown one as recorded", () => {
    expect(actionLabel("reward.update")).toBe("Edited a reward");
    expect(actionLabel("something.new")).toBe("something.new");
  });

  it("lists each changed field as from → to", () => {
    const lines = describeChanges(
      entry("reward.update", { changes: { coin_cost: { from: 150, to: 200 }, monthly_limit: { from: 2, to: "none" }, regions: { from: ["all"], to: ["south_west", "north_east"] } } }),
    );
    expect(lines).toEqual(["Points cost: 150 → 200", "Monthly limit: 2 → none", "Regions: all → south_west, north_east"]);
  });

  it("falls back to the plain details of other actions", () => {
    expect(describeChanges(entry("coupon.remove", { scope: "batch", removed: 12, nested: { x: 1 } }))).toEqual(["scope: batch", "removed: 12"]);
  });
});
