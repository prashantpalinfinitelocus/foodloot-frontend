import { afterEach, describe, expect, it, vi } from "vitest";

import { clientIpFrom } from "./client-ip";

const h = (entries: Record<string, string>) => new Headers(entries);

afterEach(() => vi.unstubAllEnvs());

describe("clientIpFrom", () => {
  it("ignores a caller's X-Client-IP unless the load balancer is known to overwrite it", () => {
    expect(clientIpFrom(h({ "x-client-ip": "203.0.113.7", "x-forwarded-for": "1.1.1.1, 2.2.2.2" }))).toBe("1.1.1.1");
    expect(clientIpFrom(h({ "x-client-ip": "203.0.113.7" }))).toBeUndefined();
    vi.stubEnv("EDGE_IP_ENABLED", "yes");
    expect(clientIpFrom(h({ "x-client-ip": "203.0.113.7" }))).toBeUndefined();
  });

  it("a different spoofed X-Client-IP on each request gives the same visitor", () => {
    const seen = new Set(
      ["9.9.9.1", "9.9.9.2", "9.9.9.3"].map((spoof) =>
        clientIpFrom(h({ "x-client-ip": spoof, "x-forwarded-for": "203.0.113.7, 34.120.77.126" })),
      ),
    );
    expect([...seen]).toEqual(["203.0.113.7"]);
  });

  it("prefers the load balancer's X-Client-IP when EDGE_IP_ENABLED=true", () => {
    vi.stubEnv("EDGE_IP_ENABLED", "true");
    expect(clientIpFrom(h({ "x-client-ip": "203.0.113.7", "x-forwarded-for": "1.1.1.1, 2.2.2.2" }))).toBe("203.0.113.7");
    expect(clientIpFrom(h({ "x-client-ip": "not-an-ip", "x-forwarded-for": "203.0.113.8, 34.120.77.126" }))).toBe("203.0.113.8");
  });

  it("takes the entry before the load balancer's own, never the first one a caller typed", () => {
    expect(clientIpFrom(h({ "x-forwarded-for": "6.6.6.6, 203.0.113.7, 34.120.77.126" }))).toBe("203.0.113.7");
    expect(clientIpFrom(h({ "x-forwarded-for": "203.0.113.7, 34.120.77.126" }))).toBe("203.0.113.7");
  });

  it("returns nothing for a direct call or junk", () => {
    expect(clientIpFrom(h({}))).toBeUndefined();
    expect(clientIpFrom(h({ "x-forwarded-for": "203.0.113.7" }))).toBeUndefined();
    expect(clientIpFrom(h({ "x-forwarded-for": "evil<script>, junk, 1.1.1.1" }))).toBeUndefined();
    vi.stubEnv("EDGE_IP_ENABLED", "true");
    expect(clientIpFrom(h({ "x-client-ip": "not-an-ip" }))).toBeUndefined();
  });

  it("understands IPv6", () => {
    expect(clientIpFrom(h({ "x-forwarded-for": "2001:db8::1, 34.120.77.126" }))).toBe("2001:db8::1");
  });
});
