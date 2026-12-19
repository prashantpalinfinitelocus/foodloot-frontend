// @vitest-environment node
import { describe, expect, it } from "vitest";

import MissingPage from "./page";

describe("an address that isn't a page", () => {
  it("answers 404", () => {
    expect(() => MissingPage()).toThrow(expect.objectContaining({ digest: expect.stringContaining("404") }));
  });
});
