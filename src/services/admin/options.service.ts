import "server-only";

import { cache } from "react";

import { ADMIN_API, DEFAULT_ADMIN_OPTIONS } from "@/constants/admin";
import { adminApi } from "@/lib/admin/api";
import { isApiError } from "@/lib/api/errors";
import type { AdminOptions } from "@/types/admin";

import { toOptions, type OptionsDto } from "./mappers";

const FALLBACK = DEFAULT_ADMIN_OPTIONS as unknown as AdminOptions;

/** Tiers, regions and statuses from GET /admin/options. A backend without the route falls back to the built-in lists. */
export const getAdminOptions = cache(async (): Promise<AdminOptions> => {
  try {
    return toOptions(await adminApi.get<OptionsDto>(ADMIN_API.options), FALLBACK);
  } catch (error) {
    if (isApiError(error) && (error.isNotFound || error.status === 0)) return FALLBACK;
    throw error;
  }
});
