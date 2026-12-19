"use server";

import { isApiError } from "@/lib/api/server-api";
import { registerDevice, removeDevice } from "@/services/device.service";
import type { ActionResult } from "@/types/action";

type DeviceResult = ActionResult<null, "SESSION_EXPIRED" | "SERVICE_ERROR">;

const MAX_TOKEN_LENGTH = 4096;

async function run(token: string, call: (token: string) => Promise<void>): Promise<DeviceResult> {
  const clean = token.trim();
  if (!clean || clean.length > MAX_TOKEN_LENGTH) {
    return { ok: false, error: { code: "SERVICE_ERROR", message: "Could not turn on alerts." } };
  }
  try {
    await call(clean);
    return { ok: true, data: null };
  } catch (error) {
    if (isApiError(error) && error.status === 401) {
      return { ok: false, error: { code: "SESSION_EXPIRED", message: "Your session has expired. Please log in again." } };
    }
    return { ok: false, error: { code: "SERVICE_ERROR", message: "Could not update alerts. Please try again." } };
  }
}

/** Saves this browser's push token so the player gets reward alerts. */
export async function registerDeviceAction(token: string): Promise<DeviceResult> {
  return run(token, registerDevice);
}

/** Forgets this browser's push token (alerts off, or logging out). */
export async function removeDeviceAction(token: string): Promise<DeviceResult> {
  return run(token, removeDevice);
}
