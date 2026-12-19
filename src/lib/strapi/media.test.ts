import { describe, expect, it } from "vitest";

import { getStrapiMediaUrl } from "./media";

describe("getStrapiMediaUrl", () => {
  it("returns null for a missing URL", () => {
    expect(getStrapiMediaUrl(null)).toBeNull();
    expect(getStrapiMediaUrl(undefined)).toBeNull();
    expect(getStrapiMediaUrl("")).toBeNull();
  });

  it("prefixes a relative upload path with the public Strapi origin", () => {
    expect(getStrapiMediaUrl("/uploads/pizza.jpg")).toBe("http://strapi.test/uploads/pizza.jpg");
  });

  it("passes absolute, protocol-relative and data URLs through unchanged", () => {
    expect(getStrapiMediaUrl("https://cdn.example.com/a.jpg")).toBe("https://cdn.example.com/a.jpg");
    expect(getStrapiMediaUrl("//cdn.example.com/a.jpg")).toBe("//cdn.example.com/a.jpg");
    expect(getStrapiMediaUrl("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
  });
});
