import {
  ACCESS_EXPIRY_SKEW_SECONDS,
  HAD_SESSION_MAX_AGE_SECONDS,
  INTRO_PENDING_MAX_AGE_SECONDS,
  LOGIN_REDIRECT_COOKIE,
  LOGIN_REDIRECT_MAX_AGE_SECONDS,
  SESSION_COOKIES,
} from "@/constants/auth";
import type { AuthSession } from "@/types/auth";

export interface SessionCookieOptions {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
  expires?: Date;
  maxAge?: number;
}

export interface CookieWriter {
  set(name: string, value: string, options: SessionCookieOptions): unknown;
}

function baseOptions(secure: boolean): SessionCookieOptions {
  return { httpOnly: true, sameSite: "lax", secure, path: "/" };
}

function expiryDate(iso: string, skewSeconds = 0): Date | undefined {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? undefined : new Date(time - skewSeconds * 1000);
}

export function setSessionCookies(store: CookieWriter, session: AuthSession, secure: boolean): void {
  store.set(SESSION_COOKIES.access, session.accessToken, {
    ...baseOptions(secure),
    expires: expiryDate(session.accessExpiresAt, ACCESS_EXPIRY_SKEW_SECONDS),
  });
  store.set(SESSION_COOKIES.refresh, session.refreshToken, {
    ...baseOptions(secure),
    expires: expiryDate(session.refreshExpiresAt),
  });
  store.set(SESSION_COOKIES.hadSession, "1", { ...baseOptions(secure), maxAge: HAD_SESSION_MAX_AGE_SECONDS });
}

export function setIntroPending(store: CookieWriter, secure: boolean): void {
  store.set(SESSION_COOKIES.introPending, "1", { ...baseOptions(secure), maxAge: INTRO_PENDING_MAX_AGE_SECONDS });
}

export function clearIntroPending(store: CookieWriter, secure: boolean): void {
  store.set(SESSION_COOKIES.introPending, "", { ...baseOptions(secure), maxAge: 0 });
}

export function clearSessionCookies(store: CookieWriter, secure: boolean): void {
  for (const name of Object.values(SESSION_COOKIES)) {
    store.set(name, "", { ...baseOptions(secure), maxAge: 0 });
  }
}

export function markSessionExpired(store: CookieWriter, secure: boolean): void {
  for (const name of Object.values(SESSION_COOKIES)) {
    if (name !== SESSION_COOKIES.sessionExpired) store.set(name, "", { ...baseOptions(secure), maxAge: 0 });
  }
  setSessionExpired(store, secure);
}

/** Shows the logged-out screen while there is no session, or while a log-in made from it still plays its intro. */
export function setSessionExpired(store: CookieWriter, secure: boolean): void {
  store.set(SESSION_COOKIES.sessionExpired, "1", { ...baseOptions(secure), maxAge: HAD_SESSION_MAX_AGE_SECONDS });
}

export function clearSessionExpired(store: CookieWriter, secure: boolean): void {
  store.set(SESSION_COOKIES.sessionExpired, "", { ...baseOptions(secure), maxAge: 0 });
}

export function setLoginRedirect(store: CookieWriter, path: string, secure: boolean): void {
  store.set(LOGIN_REDIRECT_COOKIE, path, { ...baseOptions(secure), maxAge: LOGIN_REDIRECT_MAX_AGE_SECONDS });
}

export function clearLoginRedirect(store: CookieWriter, secure: boolean): void {
  store.set(LOGIN_REDIRECT_COOKIE, "", { ...baseOptions(secure), maxAge: 0 });
}
