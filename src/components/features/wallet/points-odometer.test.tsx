import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PointsOdometer, odometerDigits } from "./points-odometer";

describe("odometerDigits", () => {
  it("pads to five drums and dims the leading zeros", () => {
    expect(odometerDigits(900)).toEqual([
      { digit: 0, dim: true },
      { digit: 0, dim: true },
      { digit: 9, dim: false },
      { digit: 0, dim: false },
      { digit: 0, dim: false },
    ]);
  });

  it("keeps the last zero lit for an empty wallet", () => {
    expect(odometerDigits(0).map((drum) => drum.dim)).toEqual([true, true, true, true, false]);
  });

  it("adds drums for balances over 99,999", () => {
    expect(odometerDigits(123456).map((drum) => drum.digit)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe("PointsOdometer", () => {
  it("reads the balance out as text", () => {
    const { container } = render(<PointsOdometer value={7620} />);
    expect(container.querySelector("p")).toHaveAttribute("aria-label", "7,620 Points");
    expect(screen.getByRole("group", { name: "7,620 Points" })).toBeInTheDocument();
  });
});
