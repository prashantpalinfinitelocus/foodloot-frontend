import { serverEnv } from "@/config/env.server";

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-f:]+$/i;

function isIp(value: string | undefined): value is string {
  return !!value && value.length <= 45 && (IPV4.test(value) || (value.includes(":") && IPV6.test(value)));
}

/**
 * The visitor's address as the load balancer saw it, or undefined for a call that did not come through it.
 *
 * Behind the load balancer `X-Forwarded-For` ends with "<client>, <load balancer>"; anything earlier was typed by the
 * caller, so only the entry just before the last one is trusted. A single entry is a direct call, not a visitor.
 * `X-Client-IP` is read only when EDGE_IP_ENABLED=true, meaning the load balancer overwrites it: otherwise a caller could
 * send a different one on every request and never hit the rate limit.
 */
export function clientIpFrom(headers: Pick<Headers, "get">): string | undefined {
  if (serverEnv.edgeIpEnabled) {
    const direct = headers.get("x-client-ip")?.trim();
    if (isIp(direct)) return direct;
  }
  const parts = (headers.get("x-forwarded-for") ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  const candidate = parts.length >= 2 ? parts[parts.length - 2] : undefined;
  return isIp(candidate) ? candidate : undefined;
}
