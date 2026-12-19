import { describe, expect, it } from "vitest";

import { isSvgImage } from "./image-format";

describe("isSvgImage", () => {
  it("recognises an SVG by name or URL, in any case and with a query or hash", () => {
    expect(isSvgImage("logo.svg")).toBe(true);
    expect(isSvgImage("http://cms.test/uploads/Logo.SVG")).toBe(true);
    expect(isSvgImage("http://cms.test/uploads/logo.svg?v=2")).toBe(true);
    expect(isSvgImage("/images/logo.svg#mark")).toBe(true);
  });

  it("treats PNG, JPG and WebP as raster", () => {
    for (const src of ["logo.png", "photo.JPG", "art.webp", "http://cms.test/svg/logo.png", "logo.svg.png"]) {
      expect(isSvgImage(src)).toBe(false);
    }
  });

  it("trusts the MIME type over the name when there is one", () => {
    expect(isSvgImage("http://cdn.test/asset/123", "image/svg+xml")).toBe(true);
    expect(isSvgImage("logo.svg", "image/png")).toBe(false);
  });
});
