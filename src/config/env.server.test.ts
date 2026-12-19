// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

async function loadServerEnv() {
  vi.resetModules();
  return (await import("./env.server")).serverEnv;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("serverEnv", () => {
  it("prefers STRAPI_API_URL for server-to-server calls", async () => {
    vi.stubEnv("STRAPI_API_URL", "http://internal:1337");
    vi.stubEnv("NEXT_PUBLIC_STRAPI_URL", "https://cms.example.com");

    expect((await loadServerEnv()).strapiApiUrl).toBe("http://internal:1337");
  });

  it("falls back to NEXT_PUBLIC_STRAPI_URL when STRAPI_API_URL is empty", async () => {
    vi.stubEnv("STRAPI_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_STRAPI_URL", "https://cms.example.com");

    expect((await loadServerEnv()).strapiApiUrl).toBe("https://cms.example.com");
  });

  it("throws a clear error naming the variables when neither is set", async () => {
    vi.stubEnv("STRAPI_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_STRAPI_URL", "");

    const env = await loadServerEnv();

    expect(() => env.strapiApiUrl).toThrow(/STRAPI_API_URL or NEXT_PUBLIC_STRAPI_URL/);
  });

  it("treats an empty token as no token", async () => {
    vi.stubEnv("STRAPI_API_TOKEN", "");

    expect((await loadServerEnv()).strapiApiToken).toBeUndefined();
  });
});
