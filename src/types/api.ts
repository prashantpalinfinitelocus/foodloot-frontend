import type { HTTP_METHODS } from "@/constants/api";

export type HttpMethod = (typeof HTTP_METHODS)[number];

export type QueryValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | QueryValue[]
  | { [key: string]: QueryValue };

export type QueryParams = Record<string, QueryValue>;

export interface NextFetchOptions {
  revalidate?: number | false;
  tags?: string[];
}

export interface ClientRequestOptions {
  query?: QueryParams;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface ApiRequestOptions extends ClientRequestOptions {
  cache?: RequestCache;
  next?: NextFetchOptions;
  timeoutMs?: number;
}
