import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import { serverApi } from "@/lib/api/server-api";
import type { ApiRequestOptions } from "@/types/api";
import type { StrapiCollectionResponse, StrapiResponse } from "@/types/strapi";

type ReadOptions = Omit<ApiRequestOptions, "body">;

export function findMany<T>(
  pluralApiId: string,
  options?: ReadOptions,
): Promise<StrapiCollectionResponse<T>> {
  return serverApi.get(API_ENDPOINTS.strapi.collection(pluralApiId), options);
}

export function findOne<T>(
  pluralApiId: string,
  documentId: string,
  options?: ReadOptions,
): Promise<StrapiResponse<T>> {
  return serverApi.get(API_ENDPOINTS.strapi.document(pluralApiId, documentId), options);
}

export function findSingle<T>(
  singularApiId: string,
  options?: ReadOptions,
): Promise<StrapiResponse<T>> {
  return serverApi.get(API_ENDPOINTS.strapi.single(singularApiId), options);
}
