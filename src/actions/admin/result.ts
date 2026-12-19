import { clearAdminToken } from "@/lib/admin/session";
import { isApiError } from "@/lib/api/errors";
import type { ActionResult } from "@/types/action";

export type AdminActionResult<T> = ActionResult<T>;

/**
 * Runs a service call and maps failures to an ActionResult the client can show.
 * A 401 means the admin JWT is gone or was rejected: the cookie is cleared and the client sends the admin to log in.
 */
export async function runAdminAction<T>(work: () => Promise<T>): Promise<AdminActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    if (!isApiError(error)) {
      return { ok: false, error: { code: "SERVICE_ERROR", message: "Something went wrong. Please try again in a moment." } };
    }
    if (error.status === 401) {
      await clearAdminToken();
      return { ok: false, error: { code: "SESSION_EXPIRED", message: "Your session has ended. Please log in again." } };
    }
    if (error.status === 403) {
      return { ok: false, error: { code: "FORBIDDEN", message: error.serverMessage ?? "You don't have permission to do that." } };
    }
    if (error.isRateLimited) {
      return { ok: false, error: { code: "RATE_LIMITED", message: "Too many attempts. Please wait a moment.", retryAfterSeconds: error.retryAfterSeconds } };
    }
    if (error.status === 409) {
      return { ok: false, error: { code: "CONFLICT", message: error.serverMessage ?? "That can't be done right now." } };
    }
    const code = error.code ?? (error.status === 0 ? "NETWORK" : "REQUEST_FAILED");
    return { ok: false, error: { code, message: error.serverMessage ?? "That didn't work. Please check the details and try again." } };
  }
}
