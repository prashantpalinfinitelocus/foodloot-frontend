import { publicEnv } from "@/config/env.public";
import { STRAPI_API_PREFIX } from "@/constants/api";
import type { ClientRequestOptions } from "@/types/api";

import { createHttpClient } from "./http-client";

export const clientApi = createHttpClient<ClientRequestOptions>({
  name: "browser",
  baseUrl: () => `${publicEnv.strapiUrl.replace(/\/+$/, "")}${STRAPI_API_PREFIX}`,
});

export { ApiError, isApiError } from "./errors";
export type { ApiErrorKind } from "./errors";
