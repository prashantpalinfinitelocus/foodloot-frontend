import { publicEnv } from "@/config/env.public";

export function getStrapiMediaUrl(
  url: string | null | undefined,
): string | null {
  if (!url) return null;
  if (/^(https?:)?\/\//.test(url) || url.startsWith("data:")) return url;
  return `${publicEnv.strapiUrl.replace(/\/+$/, "")}${url}`;
}
