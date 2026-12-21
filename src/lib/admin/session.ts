import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { serverEnv } from "@/config/env.server";
import { ADMIN_COOKIE, ADMIN_ROUTES } from "@/constants/admin";

export async function readAdminToken(): Promise<string | undefined> {
  return (await cookies()).get(ADMIN_COOKIE)?.value;
}

/** Stores the admin JWT in its own httpOnly cookie, scoped to /admin so it never travels with user-site requests. */
export async function writeAdminToken(token: string, expiresAt: string): Promise<void> {
  // A browser-session cookie (no expiry date): closing the browser ends the admin login. The token itself lasts 30 minutes.
  void expiresAt;
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: serverEnv.secureCookies,
    path: "/admin",
  });
}

/** The admin cookie, emptied and expired, for `cookies().set(...)` or a response's `cookies.set(...)`. */
export function clearedAdminCookie() {
  return {
    name: ADMIN_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "strict" as const,
    secure: serverEnv.secureCookies,
    path: "/admin",
    maxAge: 0,
  };
}

export async function clearAdminToken(): Promise<void> {
  const { name, value, ...options } = clearedAdminCookie();
  (await cookies()).set(name, value, options);
}

/** Page guard: an admin without a token goes to the login page. */
export async function requireAdminToken(): Promise<string> {
  const token = await readAdminToken();
  if (!token) redirect(ADMIN_ROUTES.login);
  return token;
}
