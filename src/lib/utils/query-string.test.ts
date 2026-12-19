import { describe, expect, it } from "vitest";

import { buildQueryString } from "./query-string";

describe("buildQueryString", () => {
  it("returns an empty string when there is nothing to serialise", () => {
    expect(buildQueryString()).toBe("");
    expect(buildQueryString({})).toBe("");
    expect(buildQueryString({ a: undefined, b: null })).toBe("");
  });

  it("serialises nested Strapi filters in bracket notation", () => {
    const qs = buildQueryString({ filters: { slug: { $eq: "pizza" } } });
    expect(decodeURIComponent(qs)).toBe("?filters[slug][$eq]=pizza");
  });

  it("indexes arrays and stringifies scalars", () => {
    const qs = buildQueryString({
      sort: ["name:asc", "createdAt:desc"],
      pagination: { page: 2, withCount: true },
    });
    expect(decodeURIComponent(qs)).toBe(
      "?sort[0]=name:asc&sort[1]=createdAt:desc&pagination[page]=2&pagination[withCount]=true",
    );
  });

  it("skips null and undefined leaves but keeps their siblings", () => {
    const qs = buildQueryString({ populate: { seo: true, cover: undefined, hero: null } });
    expect(decodeURIComponent(qs)).toBe("?populate[seo]=true");
  });

  it("URL-encodes values", () => {
    expect(buildQueryString({ q: "fish & chips" })).toBe("?q=fish+%26+chips");
  });
});
