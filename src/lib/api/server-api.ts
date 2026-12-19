import "server-only";

import { cookies } from "next/headers";

import { serverEnv } from "@/config/env.server";
import { STRAPI_API_PREFIX } from "@/constants/api";
import { SESSION_COOKIES } from "@/constants/auth";
import type { ApiRequestOptions } from "@/types/api";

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
    return { Authorization: token ? `Bearer ${token}` : undefined };
  },
  unwrap: unwrapEnvelope,
});

export const publicBackendApi = createHttpClient<ApiRequestOptions>({
  name: "backend",
  baseUrl: () => serverEnv.apiBaseUrl,
  unwrap: unwrapEnvelope,
});

export { ApiError, isApiError } from "./errors";
