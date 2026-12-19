import "server-only";

import { serverEnv } from "@/config/env.server";
import { ADMIN_API } from "@/constants/admin";
import { readAdminToken } from "@/lib/admin/session";
import { unwrapEnvelope } from "@/lib/api/envelope";
import { ApiError } from "@/lib/api/errors";
import { toApiError } from "@/lib/api/http-client";
import type { UploadedImage } from "@/types/admin";

interface UploadDto {
  url: string;
  name?: string;
  content_type?: string;
  size?: number;
}

/**
 * POST /admin/uploads (multipart, field `file`) stores a picture and returns its public URL.
 * Uses fetch directly: it sets the multipart boundary itself, which the JSON client does not.
 */
export async function uploadAdminImage(file: File): Promise<UploadedImage> {
  const form = new FormData();
  form.set("file", file, file.name);
  const token = await readAdminToken();
  const url = `${serverEnv.apiBaseUrl.replace(/\/+$/, "")}${ADMIN_API.uploads}`;
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", body: form, headers: { Authorization: token ? `Bearer ${token}` : "" }, cache: "no-store" });
  } catch (error) {
    throw toApiError(error);
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw new ApiError(`Request failed with status ${response.status}`, response.status, url, body, "HTTP");
  const dto = unwrapEnvelope(body, { config: { url } } as never) as UploadDto;
  return { url: dto.url, name: dto.name ?? file.name, contentType: dto.content_type ?? file.type, size: dto.size ?? file.size };
}
