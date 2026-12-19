import "server-only";

import { serverEnv } from "@/config/env.server";
import { createHttpClient } from "@/lib/api/http-client";
import { unwrapEnvelope } from "@/lib/api/envelope";
import type { ApiRequestOptions } from "@/types/api";

import { readAdminToken } from "./session";

/** Backend client for /admin routes. It sends the ADMIN token only; the user JWT is never used here. */
export const adminApi = createHttpClient<ApiRequestOptions>({
  name: "backend-admin",
  baseUrl: () => serverEnv.apiBaseUrl,
  headers: async () => {
    const token = await readAdminToken();
    return { Authorization: token ? `Bearer ${token}` : undefined };
  },
  unwrap: unwrapEnvelope,
});

export const adminPublicApi = createHttpClient<ApiRequestOptions>({
  name: "backend-admin-public",
  baseUrl: () => serverEnv.apiBaseUrl,
  unwrap: unwrapEnvelope,
});
