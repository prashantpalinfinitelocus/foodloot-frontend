import { describe, expect, it } from "vitest";

import { buildCsp, newNonce } from "./csp";

describe("buildCsp", () => {
  const csp = buildCsp("abc123");

  it("puts the nonce on scripts and styles and never allows unsafe-eval", () => {
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).toContain("style-src 'self' 'nonce-abc123'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(csp).not.toMatch(/(^|; )style-src [^;]*unsafe-inline/);
  });

  it("forbids framing, plugins and foreign form posts", () => {
    for (const d of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-src 'none'"]) expect(csp).toContain(d);
  });

  it("allows eval only in development", () => {
    expect(buildCsp("n", { dev: true })).toContain("'unsafe-eval'");
  });

  it("makes a different nonce each time", () => {
    expect(newNonce()).not.toBe(newNonce());
    expect(newNonce().length).toBeGreaterThanOrEqual(20);
  });
});
