import { describe, expect, it } from "vitest";

import { isoToIstDate, istDateToEndIso, istDateToStartIso } from "./dates";

describe("IST date helpers", () => {
  it("maps a calendar day to the IST start and end instants and back", () => {
    expect(istDateToStartIso("2027-01-01")).toBe("2026-12-31T18:30:00.000Z");
    expect(istDateToEndIso("2027-12-31")).toBe("2027-12-31T18:29:59.000Z");
    expect(isoToIstDate("2026-12-31T18:30:00.000Z")).toBe("2027-01-01");
    expect(istDateToStartIso("")).toBe("");
    expect(isoToIstDate(undefined)).toBe("");
  });
});
