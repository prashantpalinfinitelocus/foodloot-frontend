import { SESSION_COOKIES } from "@/constants/auth";

/** What the app shows for a visitor: the session-expired notice, the signed-in app, or the landing page. */
export type AppSession = "expired" | "app" | "landing";

/**
 * Reads it from the request cookies. A cookie counts only if it has a value: one that a server action has just cleared
 * is still listed, empty, when the page is redrawn in that same request.
 */
export function readAppSession(cookies: { get(name: string): { value: string } | undefined }): AppSession {
  const has = (name: string) => Boolean(cookies.get(name)?.value);
  const signedIn = has(SESSION_COOKIES.access) || has(SESSION_COOKIES.refresh);
  const introPending = has(SESSION_COOKIES.introPending);
  const sessionExpired = has(SESSION_COOKIES.sessionExpired);
  if (sessionExpired && (!signedIn || introPending)) return "expired";
  if (signedIn && !introPending) return "app";
  return "landing";
}
