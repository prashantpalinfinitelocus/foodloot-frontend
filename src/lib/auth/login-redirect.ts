import { PROTECTED_ROUTES } from "@/constants/routes";

/**
 * The path to land on after log-in, or null. Only a same-origin, relative path to a signed-in page is accepted,
 * so a stored value can never send the user to another site (`//evil.test`, `https://…`, `/\evil`).
 */
export function safeLoginRedirect(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  let url: URL;
  try {
    url = new URL(value, "http://app.invalid");
  } catch {
    return null;
  }
  if (url.origin !== "http://app.invalid") return null;
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  return PROTECTED_ROUTES.includes(path) ? `${path}${url.search}` : null;
}
