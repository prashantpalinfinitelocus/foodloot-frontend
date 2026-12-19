import { describe, expect, it } from "vitest";

import robots from "./robots";
import sitemap from "./sitemap";

describe("robots.txt and sitemap.xml", () => {
  it("allows every page and points to the sitemap on the site's own URL", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: "/admin" },
      sitemap: "http://localhost:3000/sitemap.xml",
    });
  });

  it("lists the public pages, the legal documents included", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "http://localhost:3000/",
      "http://localhost:3000/terms-and-conditions",
      "http://localhost:3000/terms-of-use",
    ]);
  });
});
