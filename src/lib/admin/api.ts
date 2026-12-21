import "server-only";

import { serverEnv } from "@/config/env.server";
import { headers } from "next/headers";

import { createHttpClient } from "@/lib/api/http-client";
import { clientIpFrom } from "@/lib/security/client-ip";
import { internalKey } from "@/lib/api/server-api";
import { unwrapEnvelope } from "@/lib/api/envelope";
import type { ApiRequestOptions } from "@/types/api";

import { readAdminToken } from "./session";

/** Backend client for /admin routes. It sends the ADMIN token only; the user JWT is never used here. */
export const adminApi = createHttpClient<ApiRequestOptions>({
  name: "backend-admin",
  baseUrl: () => serverEnv.apiBaseUrl,
  headers: async () => {
    const token = await readAdminToken();
    return { Authorization: token ? `Bearer ${token}` : undefined, ...internalKey(), ...(await visitor()) };
  },
  unwrap: unwrapEnvelope,
});

async function visitor(): Promise<Record<string, string>> {
  try {
    const ip = clientIpFrom(await headers());
    return ip ? { "X-Client-IP": ip } : {};
  } catch {
    return {};
  }
}

export const adminPublicApi = createHttpClient<ApiRequestOptions>({
  name: "backend-admin-public",
  baseUrl: () => serverEnv.apiBaseUrl,
  headers: async () => ({ ...internalKey(), ...(await visitor()) }),
  unwrap: unwrapEnvelope,
});
