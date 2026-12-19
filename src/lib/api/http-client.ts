import axios, { type AxiosRequestConfig, type AxiosResponse } from "axios";

import { publicEnv } from "@/config/env.public";

import { buildQueryString } from "@/lib/utils/query-string";
import type { ApiRequestOptions, ClientRequestOptions, HttpMethod, QueryParams } from "@/types/api";

import { ApiError } from "./errors";
import { formatLoggedBody } from "./log-format";

type HeaderMap = Record<string, string | undefined>;

export interface HttpClientConfig {
  name?: string;
  baseUrl: () => string;
  headers?: () => HeaderMap | Promise<HeaderMap>;
  unwrap?: (body: unknown, response: AxiosResponse) => unknown;
}

function parseRetryAfter(value: unknown): number | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds));
  const date = Date.parse(String(value));
  return Number.isNaN(date) ? undefined : Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

const startedAt = new WeakMap<object, number>();

function logCall(name: string, config: AxiosRequestConfig | undefined, outcome: string, body?: unknown): void {
  if (!publicEnv.logApiCalls || !config) return;
  const started = startedAt.get(config);
  const ms = started === undefined ? "" : ` (${Math.round(performance.now() - started)}ms)`;
  const method = (config.method ?? "get").toUpperCase();
  console.info(`[api:${name}] ${method} ${axios.getUri(config)} → ${outcome}${ms}\n${formatLoggedBody(body)}`);
}

function describeFailure(error: ApiError): string {
  if (error.kind !== "HTTP") return error.kind;
  return [error.status, error.code].filter(Boolean).join(" ");
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (!axios.isAxiosError(error)) {
    const message = error instanceof Error ? error.message : "Network request failed";
    return new ApiError(message, 0, "", error, "NETWORK");
  }

  const url = error.config ? axios.getUri(error.config) : "";

  if (error.response) {
    const { status, data, headers } = error.response;
    return new ApiError(
      `Request failed with status ${status}`,
      status,
      url,
      data === "" ? undefined : data,
      "HTTP",
      parseRetryAfter(headers?.["retry-after"]),
    );
  }

  if (axios.isCancel(error) || error.code === "ERR_CANCELED") {
    return new ApiError("Request was cancelled", 0, url, error, "CANCELLED");
  }

  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return new ApiError("Request timed out", 0, url, error, "TIMEOUT");
  }

  return new ApiError(error.message || "Network request failed", 0, url, error, "NETWORK");
}

export function createHttpClient<TOptions extends ClientRequestOptions = ApiRequestOptions>(
  config: HttpClientConfig,
) {
  const name = config.name ?? "api";

  const instance = axios.create({
    adapter: "fetch",
    headers: { Accept: "application/json" },
    paramsSerializer: {
      serialize: (params) => buildQueryString(params as QueryParams).replace(/^\?/, ""),
    },
  });

  instance.interceptors.request.use(async (request) => {
    request.baseURL = config.baseUrl().replace(/\/+$/, "");
    const extra = (await config.headers?.()) ?? {};
    for (const [header, value] of Object.entries(extra)) {
      if (value) request.headers.set(header, value);
    }
    if (publicEnv.logApiCalls) startedAt.set(request, performance.now());
    return request;
  });

  instance.interceptors.response.use(
    (response) => {
      const received: unknown = response.data;
      if (config.unwrap && response.status !== 204) {
        try {
          response.data = config.unwrap(response.data, response);
        } catch (error) {
          const apiError = toApiError(error);
          logCall(name, response.config, describeFailure(apiError), received);
          return Promise.reject(apiError);
        }
      }
      logCall(name, response.config, String(response.status), received);
      return response;
    },
    (error: unknown) => {
      if (!axios.isAxiosError(error) && !(error instanceof ApiError)) return Promise.reject(error);
      const apiError = toApiError(error);
      logCall(name, axios.isAxiosError(error) ? error.config : undefined, describeFailure(apiError), apiError.details);
      return Promise.reject(apiError);
    },
  );

  async function request<T>(method: HttpMethod, path: string, options: TOptions = {} as TOptions): Promise<T> {
    const { query, body, headers, signal, timeoutMs, cache, next }: ApiRequestOptions = options;

    const fetchOptions: RequestInit & { next?: ApiRequestOptions["next"] } = {};
    if (cache) fetchOptions.cache = cache;
    if (next) fetchOptions.next = next;

    const requestConfig: AxiosRequestConfig = {
      method,
      url: path,
      params: query,
      data: body,
      headers,
      signal,
      timeout: timeoutMs,
      fetchOptions,
    };

    const response = await instance.request<T>(requestConfig);
    return (response.status === 204 ? undefined : response.data) as T;
  }

  type Options = Omit<TOptions, "body">;

  return {
    instance,
    request,
    get: <T>(path: string, options?: Options) => request<T>("GET", path, options as TOptions),
    delete: <T>(path: string, options?: Options) => request<T>("DELETE", path, options as TOptions),
    post: <T>(path: string, body?: unknown, options?: Options) =>
      request<T>("POST", path, { ...options, body } as TOptions),
    put: <T>(path: string, body?: unknown, options?: Options) =>
      request<T>("PUT", path, { ...options, body } as TOptions),
    patch: <T>(path: string, body?: unknown, options?: Options) =>
      request<T>("PATCH", path, { ...options, body } as TOptions),
  };
}

export type HttpClient = ReturnType<typeof createHttpClient>;
