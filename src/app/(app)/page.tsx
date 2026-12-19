import type { Metadata } from "next";
import { cookies } from "next/headers";

import { LandingScreen } from "@/components/features/landing/landing-screen";
import { VIEWS } from "@/constants/views";
import { readAppSession } from "@/lib/auth/app-session";
import { getAssets } from "@/services/media.service";

/** Signed in, `/` is Home and titled so; signed out, the landing page keeps the site's own title. */
export async function generateMetadata(): Promise<Metadata> {
  const home = readAppSession(await cookies()) === "app";
  return { alternates: { canonical: "/" }, ...(home && { title: VIEWS.home.docTitle }) };
}

/** The landing page; a signed-in visitor sees the app instead, from the layout. */
export default async function RootPage() {
  const { landing } = await getAssets();
  return <LandingScreen images={landing} />;
}
