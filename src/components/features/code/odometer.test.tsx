import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Odometer } from "./odometer";

describe("Odometer", () => {
  it("announces the formatted value", () => {
    render(<Odometer value={7620} />);
    expect(screen.getByRole("img", { name: "7,620" })).toBeInTheDocument();
  });

  it("pads to five digits, each rolling further than the one before", async () => {
    render(<Odometer value={7620} />);
    const strips = screen.getAllByTestId("odometer-strip");
    expect(strips).toHaveLength(5);
    // digits 0,7,6,2,0 roll through index*10 + digit steps, ending on the digit
    expect(strips.map((strip) => strip.children.length)).toEqual([1, 18, 27, 33, 41]);
    expect(strips.map((strip) => strip.lastElementChild?.textContent)).toEqual(["0", "7", "6", "2", "0"]);
    // 7 rolls 17 of its 18 digits: 17/18 of the strip, whatever the digit height
    await waitFor(() => expect(strips[1]?.style.transform).toBe("translateY(-94.4444%)"));
  });

  it("grows past five digits", () => {
    render(<Odometer value={123456} />);
    expect(screen.getAllByTestId("odometer-strip")).toHaveLength(6);
  });
});
