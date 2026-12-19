import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_ROUTES } from "@/constants/admin";
import { clearedAdminCookie } from "@/lib/admin/session";

export const dynamic = "force-dynamic";

/**
 * Where the panel sends an admin whose token the backend rejected (expired or signed out elsewhere). A page can't
 * delete a cookie, and the login page opens the panel for anyone holding one, so going straight to the login page
 * bounced between the two forever. This clears the cookie first.
 */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL(ADMIN_ROUTES.login, request.url));
  response.cookies.set(clearedAdminCookie());
  response.headers.set("Cache-Control", "no-store");
  return response;
}
