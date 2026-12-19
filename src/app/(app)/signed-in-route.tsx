import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ROUTES } from "@/constants/routes";
import { VIEWS, type AppView } from "@/constants/views";
import { readAppSession } from "@/lib/auth/app-session";

/** A screen's page: titled like the screen and kept out of search results. */
export function signedInRouteMetadata(view: AppView): Metadata {
  return { title: VIEWS[view].docTitle, robots: { index: false, follow: false } };
}

/**
 * The page behind a screen's address. The layout draws the screen (it reads the address), so the page has
 * nothing of its own; it only turns away a visitor who isn't signed in, should one get past the proxy.
 */
export async function SignedInRoute() {
  if (readAppSession(await cookies()) !== "app") redirect(ROUTES.landing);
  return null;
}
