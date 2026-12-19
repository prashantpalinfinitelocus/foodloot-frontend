import { describe, expect, it } from "vitest";

import { imageTypeOf, validateImageFile, validateImageLink } from "./image-validation";

const file = (name: string, type: string, size = 1000) => ({ name, type, size });

describe("validateImageFile", () => {
  it.each([
    ["a.png", "image/png"],
    ["a.jpg", "image/jpeg"],
    ["a.webp", "image/webp"],
    ["a.svg", "image/svg+xml"],
  ])("accepts %s", (name, type) => expect(validateImageFile(file(name, type))).toBeUndefined());

  it("falls back to the extension when the browser sends no type", () => {
    expect(imageTypeOf(file("logo.JPEG", ""))).toBe("image/jpeg");
    expect(validateImageFile(file("logo.png", ""))).toBeUndefined();
  });

  it("rejects other types, even with a picture extension", () => {
    expect(validateImageFile(file("a.gif", "image/gif"))).toMatch(/PNG, JPG, WebP, SVG/);
    expect(validateImageFile(file("a.png", "application/pdf"))).toBeDefined();
    expect(validateImageFile(file("a.txt", ""))).toBeDefined();
  });

  it("rejects empty and oversize files", () => {
    expect(validateImageFile(file("a.png", "image/png", 0))).toMatch(/empty/);
    expect(validateImageFile(file("a.png", "image/png", 5 * 1024 * 1024))).toBeUndefined();
    expect(validateImageFile(file("a.png", "image/png", 5 * 1024 * 1024 + 1))).toMatch(/5 MB/);
  });
});

describe("validateImageLink", () => {
  it("accepts https links and an empty value", () => {
    expect(validateImageLink("https://storage.googleapis.com/b/a.png")).toBeUndefined();
    expect(validateImageLink("  ")).toBeUndefined();
  });
  it("rejects http, junk and spaces", () => {
    expect(validateImageLink("http://x.com/a.png")).toMatch(/https/);
    expect(validateImageLink("not a link")).toBeDefined();
    expect(validateImageLink("https://x.com/a b.png")).toMatch(/spaces/);
    expect(validateImageLink("ftp://x.com/a.png")).toBeDefined();
  });
});
