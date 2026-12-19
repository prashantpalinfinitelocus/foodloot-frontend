import axios, { type AxiosResponse } from "axios";

import { ApiError } from "./errors";

export interface Envelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

function isEnvelope(body: unknown): body is Envelope<unknown> {
  return Boolean(body) && typeof body === "object" && typeof (body as Envelope<unknown>).success === "boolean";
}

export function unwrapEnvelope(body: unknown, response: AxiosResponse): unknown {
  if (!isEnvelope(body)) return body;
  if (body.success) return body.data;
  throw new ApiError(
    body.error?.message ?? `Request failed with status ${response.status}`,
    response.status,
    axios.getUri(response.config),
    body,
    "HTTP",
  );
}
