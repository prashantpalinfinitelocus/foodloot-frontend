import type { NextConfig } from "next";

type RemotePatterns = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>;

function getImagePatterns(): RemotePatterns {
  const sources = {
    NEXT_PUBLIC_STRAPI_URL: process.env.NEXT_PUBLIC_STRAPI_URL,
    STRAPI_API_URL: process.env.STRAPI_API_URL,
    API_BASE_URL: process.env.API_BASE_URL,
  };

  const patterns: RemotePatterns = [];
  const seen = new Set<string>();

  for (const [name, value] of Object.entries(sources)) {
    if (!value) continue;

    let url: URL;
    try {
      url = new URL(value);
    } catch {
      console.error("Invalid %s: %s", name, value);
      continue;
    }

    if (seen.has(url.origin)) continue;
    seen.add(url.origin);

    patterns.push({
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      port: url.port,
      pathname: "/**",
    });
  }

  // Extra https hosts for media, e.g. storage.googleapis.com when Strapi uploads live in Cloud Storage.
  for (const host of (process.env.IMAGE_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean)) {
    if (seen.has(`https://${host}`)) continue;
    seen.add(`https://${host}`);
    patterns.push({ protocol: "https", hostname: host, pathname: "/**" });
  }

  if (patterns.length === 0) {
    console.warn("No image hosts configured: set NEXT_PUBLIC_STRAPI_URL and/or API_BASE_URL");
  }

  return patterns;
}

// On every response, files and errors included. The page Content-Security-Policy (with its per-request nonce) is set
// in src/proxy.ts.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: false,
  partialPrefetching: false,
  poweredByHeader: false,
  // Admin voucher files go up to 20 MB through server actions; the default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "21mb" } },
  images: {
    remotePatterns: getImagePatterns(),
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      {
        source: "/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, proxy-revalidate" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
      // Pages stay no-store (`/` is the landing page or the signed-in app depending on cookies), but the files in
      // public/ are the same for everyone: let browsers and CDNs keep them for a day. Listed last, so these win.
      ...["/images/:path*", "/fonts/:path*"].map((source) => ({
        source,
        // Cache-Control outranks the Pragma / Expires set above, so those need no override.
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      })),
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
