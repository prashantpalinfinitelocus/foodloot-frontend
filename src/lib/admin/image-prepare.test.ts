import { describe, expect, it } from "vitest";

import { prepareImageForUpload } from "./image-prepare";

describe("prepareImageForUpload", () => {
  it("sends PNG, JPG and WebP files through untouched", async () => {
    for (const [name, type] of [["a.png", "image/png"], ["a.jpg", "image/jpeg"], ["a.webp", "image/webp"]] as const) {
      const file = new File(["x"], name, { type });
      expect(await prepareImageForUpload(file)).toBe(file);
    }
  });
});
