// @vitest-environment node
import http from "node:http";
import type { AddressInfo } from "node:net";

import { http as mswHttp, passthrough } from "msw";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import "../../../scripts/method-guard.mjs";
import { server as mocks } from "../../../tests/msw/server";

let server: http.Server;
let reached: string[];

function call(method: string): Promise<{ status: number; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: (server.address() as AddressInfo).port, method, path: "/" }, (res) => {
      res.resume();
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers }));
    });
    req.on("error", reject);
    req.end();
  });
}

// Real loopback calls to a stand-in for the Next server; the suite fails on unmocked requests otherwise.
beforeEach(() => {
  reached = [];
  mocks.use(mswHttp.all(/^http:\/\/127\.0\.0\.1:\d+/, () => passthrough()));
});
beforeAll(async () => {
  server = http.createServer((req, res) => {
    reached.push(req.method ?? "");
    res.end("ok");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe("method guard", () => {
  it("answers TRACE with 405 and never hands it to the server", async () => {
    const res = await call("TRACE");
    expect(res.status).toBe(405);
    expect(res.headers.allow).toBe("GET, HEAD, POST, OPTIONS");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(reached).toEqual([]);
  });

  it.each(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])("lets %s through", async (method) => {
    expect((await call(method)).status).toBe(200);
    expect(reached).toEqual([method]);
  });
});
