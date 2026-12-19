import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import { backendApi } from "@/lib/api/server-api";
import type { MessageDto } from "@/types/auth";

export async function registerDevice(token: string): Promise<void> {
  await backendApi.post<MessageDto>(API_ENDPOINTS.user.devices, { token, platform: "web" });
}

export async function removeDevice(token: string): Promise<void> {
  await backendApi.request<MessageDto>("DELETE", API_ENDPOINTS.user.devices, { body: { token } });
}
