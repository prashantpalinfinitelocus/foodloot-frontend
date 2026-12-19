import "server-only";

import { publicEnv } from "./env.public";

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". See .env.example.`,
    );
  }
  return value;
}

export const serverEnv = {
  get strapiApiUrl(): string {
    return required(
      "STRAPI_API_URL or NEXT_PUBLIC_STRAPI_URL",
      process.env.STRAPI_API_URL || publicEnv.strapiUrl,
    );
  },
  get strapiApiToken(): string | undefined {
    return process.env.STRAPI_API_TOKEN || undefined;
  },
  get apiBaseUrl(): string {
    return required("API_BASE_URL", process.env.API_BASE_URL);
  },
  get secureCookies(): boolean {
    if (process.env.COOKIE_SECURE) return process.env.COOKIE_SECURE !== "false";
    return process.env.NODE_ENV === "production";
  },
};
