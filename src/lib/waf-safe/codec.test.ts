// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { decodeBase64Url, restoreHeaders } from "../../../scripts/waf-safe-proxy.mjs";
import { toBase64Url, wafSafeFetch, WAF_SAFE_CONTENT_TYPE_HEADER, WAF_SAFE_HEADER } from "./codec";

const BLOCKED_BODIES = ['["9999222200","123456"]', '[{"mobile":"9999222200"}]', '["a,b"]', '[["a","b"]]'];

describe("base64url codec", () => {
  it.each(BLOCKED_BODIES)("round-trips %s through the proxy decoder", (body) => {
    const encoded = toBase64Url(new TextEncoder().encode(body));
    expect(encoded).toMatch(/^[A-Za-z0-9_-]*$/); // none of the characters the firewall rule reacts to
    expect(decodeBase64Url(encoded).toString("utf8")).toBe(body);
  });

  it("handles non-ASCII and large bodies", () => {
    const body = JSON.stringify(["नमस्ते".repeat(20000)]);
    expect(decodeBase64Url(toBase64Url(new TextEncoder().encode(body))).toString("utf8")).toBe(body);
  });
});

describe("wafSafeFetch", () => {
  const actionInit = (body: BodyInit) => ({
    method: "POST",
    headers: { "Next-Action": "abc", "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component" },
    body,
  });

  it("encodes a Server Action body and records the original content type", async () => {
    const base = vi.fn().mockResolvedValue(new Response("ok"));
    await wafSafeFetch(base)("/", actionInit('["a","b"]'));

    const [, init] = base.mock.calls[0] as [unknown, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get(WAF_SAFE_HEADER)).toBe("1");
    expect(headers.get(WAF_SAFE_CONTENT_TYPE_HEADER)).toBe("text/plain;charset=UTF-8");
    expect(headers.get("next-action")).toBe("abc");
    expect(decodeBase64Url(init.body as string).toString("utf8")).toBe('["a","b"]');
  });

  it("keeps a multipart boundary so the proxy can restore it", async () => {
    const base = vi.fn().mockResolvedValue(new Response("ok"));
    const form = new FormData();
    form.set("0", '["$K1"]');
    await wafSafeFetch(base)("/", { method: "POST", headers: { "Next-Action": "abc" }, body: form });

    const [, init] = base.mock.calls[0] as [unknown, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get(WAF_SAFE_CONTENT_TYPE_HEADER)).toMatch(/^multipart\/form-data; boundary=/);
    expect(decodeBase64Url(init.body as string).toString("utf8")).toContain('name="0"');
  });

  it("leaves every other request alone", async () => {
    const base = vi.fn().mockResolvedValue(new Response("ok"));
    const init = { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"a":"b"}' };
    await wafSafeFetch(base)("/api", init);
    await wafSafeFetch(base)("/page", { headers: { RSC: "1" } });
    expect(base).toHaveBeenNthCalledWith(1, "/api", init);
    expect(base).toHaveBeenNthCalledWith(2, "/page", { headers: { RSC: "1" } });
  });
});

describe("restoreHeaders", () => {
  it("brings back the content type, drops the markers and fixes the length", () => {
    const out = restoreHeaders(
      { "x-fl-b64": "1", "x-fl-ct": "multipart/form-data; boundary=x", "content-type": "text/plain", "next-action": "abc", "transfer-encoding": "chunked" },
      42,
    );
    expect(out).toEqual({ "content-type": "multipart/form-data; boundary=x", "next-action": "abc", "content-length": "42" });
  });
});
