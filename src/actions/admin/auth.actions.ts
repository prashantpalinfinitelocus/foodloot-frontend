"use server";

import { redirect } from "next/navigation";

import { ADMIN_ROUTES } from "@/constants/admin";
import { clearAdminToken, writeAdminToken } from "@/lib/admin/session";
import { isApiError } from "@/lib/api/errors";
import { adminLogin } from "@/services/admin/auth.service";
import type { ActionResult } from "@/types/action";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function adminLoginAction(email: string, password: string): Promise<ActionResult<null>> {
  const cleanEmail = email.trim();
  if (!EMAIL.test(cleanEmail) || !password) {
    return { ok: false, error: { code: "INVALID_INPUT", message: "Enter your work email and password." } };
  }
  try {
    const session = await adminLogin(cleanEmail, password);
    await writeAdminToken(session.token, session.expiresAt);
    return { ok: true, data: null };
  } catch (error) {
    if (isApiError(error) && (error.status === 401 || error.status === 400)) {
      return { ok: false, error: { code: "INVALID_CREDENTIALS", message: "That email and password don't match." } };
    }
    if (isApiError(error) && error.isRateLimited) {
      return { ok: false, error: { code: "RATE_LIMITED", message: "Too many attempts. Try again in a minute." } };
    }
    return { ok: false, error: { code: "SERVICE_ERROR", message: "Something went wrong. Please try again in a moment." } };
  }
}

export async function adminLogoutAction(): Promise<never> {
  await clearAdminToken();
  redirect(ADMIN_ROUTES.login);
}
