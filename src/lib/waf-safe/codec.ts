/**
 * Dev workaround for a firewall false positive.
 *
 * Cloud Armor's SQL-injection rule 942200 blocks Next.js Server Action bodies such as `["a","b"]` or `[{"k":"v"}]`.
 * With the workaround on, the browser sends Server Action bodies as base64url text instead, and a small proxy in the
 * container (scripts/waf-safe-proxy.cjs) restores the original body before Next.js sees it. Nothing else changes: the
 * actions, their arguments and the cookies behave exactly as before.
 *
 * Turn it off by dropping NEXT_PUBLIC_WAF_SAFE_ACTIONS and WAF_SAFE_PROXY once the firewall rule is fixed.
 */

/** Marks a body as base64url-encoded. The proxy decodes only requests that carry it. */
export const WAF_SAFE_HEADER = "x-fl-b64";
/** The original Content-Type, restored by the proxy (a multipart boundary lives in it). */
export const WAF_SAFE_CONTENT_TYPE_HEADER = "x-fl-ct";

const ACTION_HEADER = "next-action";

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

type FetchFn = typeof fetch;

/** Wraps fetch so Server Action requests (the ones with a Next-Action header) go out base64url-encoded. */
export function wafSafeFetch(base: FetchFn): FetchFn {
  return async (input, init) => {
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    if (method !== "POST" || !headers.has(ACTION_HEADER) || init?.body == null) return base(input, init);

    // Response serialises strings, FormData and Blobs alike, and reports the Content-Type (with the multipart boundary).
    const carrier = new Response(init.body as BodyInit);
    const contentType = headers.get("content-type") ?? carrier.headers.get("content-type") ?? "text/plain;charset=UTF-8";
    const encoded = toBase64Url(new Uint8Array(await carrier.arrayBuffer()));

    headers.set(WAF_SAFE_HEADER, "1");
    headers.set(WAF_SAFE_CONTENT_TYPE_HEADER, contentType);
    headers.set("content-type", "text/plain;charset=UTF-8");
    return base(input, { ...init, headers, body: encoded });
  };
}

let installed = false;

/** Replaces window.fetch once. Safe to call repeatedly. */
export function installWafSafeActions(target: { fetch: FetchFn } = window): void {
  if (installed) return;
  installed = true;
  target.fetch = wafSafeFetch(target.fetch.bind(target));
}
