import "server-only";

import { cookies, headers } from "next/headers";

import { serverEnv } from "@/config/env.server";
import { STRAPI_API_PREFIX } from "@/constants/api";
import { SESSION_COOKIES } from "@/constants/auth";
import type { ApiRequestOptions } from "@/types/api";

import { clientIpFrom } from "@/lib/security/client-ip";

import { unwrapEnvelope } from "./envelope";
import { createHttpClient } from "./http-client";

export const serverApi = createHttpClient<ApiRequestOptions>({
  name: "strapi",
  baseUrl: () => `${serverEnv.strapiApiUrl.replace(/\/+$/, "")}${STRAPI_API_PREFIX}`,
  headers: () => {
    const token = serverEnv.strapiApiToken;
    return { Authorization: token ? `Bearer ${token}` : undefined };
  },
});

/**
 * The visitor's address, passed on so the API limits each visitor on their own. Without it every call made on behalf
 * of every visitor would share this server's address and its limit.
 */
async function visitorAddress(): Promise<Record<string, string>> {
  try {
    const ip = clientIpFrom(await headers());
    return ip ? { "X-Client-IP": ip } : {};
  } catch {
    return {}; // no request in scope (a build or a background task)
  }
}

/** The shared key that tells the API this call comes from our own website, so it gets the internal rate allowance. */
function internalKey(): Record<string, string> {
  const key = serverEnv.internalApiKey;
  return key ? { "X-Internal-Key": key } : {};
}

async function readAccessToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIES.access)?.value;
}

export const backendApi = createHttpClient<ApiRequestOptions>({
  name: "backend",
  baseUrl: () => {
    return serverEnv.apiBaseUrl
  },
  headers: async () => {
    const token = await readAccessToken();
    return { Authorization: token ? `Bearer ${token}` : undefined, ...internalKey(), ...(await visitorAddress()) };
  },
  unwrap: unwrapEnvelope,
});

export const publicBackendApi = createHttpClient<ApiRequestOptions>({
  name: "backend",
  baseUrl: () => serverEnv.apiBaseUrl,
  headers: async () => ({ ...internalKey(), ...(await visitorAddress()) }),
  unwrap: unwrapEnvelope,
});

export { internalKey };
export { ApiError, isApiError } from "./errors";
