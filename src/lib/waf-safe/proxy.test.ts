import http from "node:http";
import type { AddressInfo } from "node:net";

import { http as mswHttp, passthrough } from "msw";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { server } from "../../../tests/msw/server";

import { createHandler } from "../../../scripts/waf-safe-proxy.mjs";
import { toBase64Url } from "./codec";

type Seen = { method?: string; url?: string; headers: http.IncomingHttpHeaders; body: string };
let seen: Seen;
let upstream: http.Server;
let proxy: http.Server;

function call(options: http.RequestOptions, body?: string): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: (proxy.address() as AddressInfo).port, ...options }, (res) => {
      let text = "";
      res.on("data", (c) => (text += c));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, text }));
    });
    req.on("error", reject);
    req.end(body);
  });
}

// The suite fails on unmocked requests; these are real loopback calls between the proxy and a local stand-in for Next.js.
beforeEach(() => server.use(mswHttp.all(/^http:\/\/127\.0\.0\.1:\d+/, () => passthrough())));

beforeAll(async () => {
  upstream = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      seen = { method: req.method, url: req.url, headers: req.headers, body };
      res.writeHead(200, { "content-type": "text/x-component" });
      res.end("echo");
    });
  });
  await new Promise<void>((r) => upstream.listen(0, "127.0.0.1", r));
  proxy = http.createServer(createHandler((upstream.address() as AddressInfo).port));
  await new Promise<void>((r) => proxy.listen(0, "127.0.0.1", r));
});

afterAll(() => {
  proxy.close();
  upstream.close();
});

describe("waf-safe proxy", () => {
  it("decodes an encoded Server Action body before it reaches Next.js", async () => {
    const original = '["9999222200","123456"]';
    const res = await call(
      { method: "POST", path: "/", headers: { "x-fl-b64": "1", "x-fl-ct": "text/plain;charset=UTF-8", "next-action": "abc", "content-type": "text/plain" } },
      toBase64Url(new TextEncoder().encode(original)),
    );

    expect(res).toEqual({ status: 200, text: "echo" });
    expect(seen.body).toBe(original);
    expect(seen.headers["content-type"]).toBe("text/plain;charset=UTF-8");
    expect(seen.headers["content-length"]).toBe(String(original.length));
    expect(seen.headers["next-action"]).toBe("abc");
    expect(seen.headers["x-fl-b64"]).toBeUndefined();
  });

  it("passes plain requests through untouched", async () => {
    await call({ method: "POST", path: "/x?y=1", headers: { "content-type": "application/json" } }, '{"a":"b"}');
    expect(seen.url).toBe("/x?y=1");
    expect(seen.body).toBe('{"a":"b"}');
    expect(seen.headers["content-type"]).toBe("application/json");
  });

  it("answers 413 for an oversized encoded body", async () => {
    const res = await call({ method: "POST", path: "/", headers: { "x-fl-b64": "1" } }, "A".repeat(2 * 1024 * 1024 + 10));
    expect(res.status).toBe(413);
  });
});
