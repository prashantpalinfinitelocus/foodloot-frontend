// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { guardRequest } from "./request-guard";

const HOSTS = ["host1.example.com"];
const req = (method = "GET", headers: Record<string, string> = {}, path = "/rewards?utm_source=x") =>
  new NextRequest(new URL(path, "http://localhost:3000"), { method, headers: { host: "host1.example.com", ...headers } });

describe("guardRequest", () => {
  it("lets an ordinary request through", () => {
    expect(guardRequest(req(), HOSTS)).toBeNull();
    expect(guardRequest(req("POST"), HOSTS)).toBeNull();
    expect(guardRequest(req("HEAD"), HOSTS)).toBeNull();
  });

  it("answers 400 to a forged Host and ignores X-Forwarded-Host", () => {
    expect(guardRequest(req("GET", { host: "evil.example" }), HOSTS)?.status).toBe(400);
    expect(guardRequest(req("GET", { host: "host1.example.com.evil.example" }), HOSTS)?.status).toBe(400);
    expect(guardRequest(req("GET", { "x-forwarded-host": "evil.example" }), HOSTS)).toBeNull();
  });

  it("allows any host when no list is configured, and loopback always", () => {
    expect(guardRequest(req("GET", { host: "anything.example" }), [])).toBeNull();
    expect(guardRequest(req("GET", { host: "localhost:3000" }), HOSTS)).toBeNull();
  });

  it("answers 405 with an Allow header to methods no page uses", () => {
    for (const method of ["PUT", "PATCH", "DELETE"]) {
      const response = guardRequest(req(method), HOSTS);
      expect(response?.status, method).toBe(405);
      expect(response?.headers.get("allow")).toContain("GET");
    }
  });

  it("redirects plain HTTP to HTTPS on the same address, keeping the path and query", () => {
    const response = guardRequest(req("GET", { "x-forwarded-proto": "http" }), HOSTS);
    expect(response?.status).toBe(308);
    expect(response?.headers.get("location")).toBe("https://host1.example.com/rewards?utm_source=x");
  });

  it("never redirects to a host that is not ours", () => {
    expect(guardRequest(req("GET", { host: "evil.example", "x-forwarded-proto": "http" }), HOSTS)?.status).toBe(400);
  });
});
