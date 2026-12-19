import "server-only";

import { cache } from "react";

import { API_ENDPOINTS } from "@/constants/api";
import type { Assets } from "@/constants/assets";
import { publicBackendApi } from "@/lib/api/server-api";
import { resolveAssets } from "@/lib/media/resolve-assets";
import type { MediaDto } from "@/types/media";

export async function getMedia(): Promise<MediaDto[]> {
  const items = await publicBackendApi.get<MediaDto[]>(API_ENDPOINTS.media);
  return Array.isArray(items) ? items : [];
}

export const getAssets = cache(async (): Promise<Assets> => {
  try {
    return resolveAssets(await getMedia());
  } catch {
    return resolveAssets([]);
  }
});
