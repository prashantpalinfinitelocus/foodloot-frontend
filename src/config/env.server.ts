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
  /** Host header values the site answers to (ALLOWED_HOSTS, comma separated); empty means any, for local runs. */
  get allowedHosts(): string[] {
    return (process.env.ALLOWED_HOSTS ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
  },
  /**
   * True only when the load balancer overwrites X-Client-IP with the visitor's address (EDGE_IP_ENABLED=true, the same flag
   * the API reads). Anywhere else that header is typed by the caller, so it must not decide who is rate limited.
   */
  get edgeIpEnabled(): boolean {
    return process.env.EDGE_IP_ENABLED === "true";
  },
  /** Shared with the API (X-Internal-Key): its calls get the API's larger internal rate allowance. */
  get internalApiKey(): string | undefined {
    return process.env.INTERNAL_API_KEY || undefined;
  },
  /** Page views and actions a visitor may make a minute (PAGE_RATE_READ_PER_MIN / PAGE_RATE_WRITE_PER_MIN). */
  get pageRateLimits(): { reads: number; writes: number } {
    return { reads: Number(process.env.PAGE_RATE_READ_PER_MIN ?? 90), writes: Number(process.env.PAGE_RATE_WRITE_PER_MIN ?? 60) };
  },
  /** True while running `next dev`: the CSP then allows the eval React's dev tooling needs. */
  get isDevelopment(): boolean {
    return process.env.NODE_ENV === "development";
  },
  get secureCookies(): boolean {
    if (process.env.COOKIE_SECURE) return process.env.COOKIE_SECURE !== "false";
    return process.env.NODE_ENV === "production";
  },
};
