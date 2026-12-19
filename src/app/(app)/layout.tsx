import { cookies } from "next/headers";

import { SessionExpiredScreen } from "@/components/features/auth/session-expired-screen";
import { readAppSession } from "@/lib/auth/app-session";

import { SignedInApp } from "./signed-in-app";

/**
 * Every app address (`/`, `/wallet`, `/profile`…) shares this layout, so the signed-in app is mounted once and
 * moving between its screens never reloads it: the screens animate in place and the address follows along.
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const session = readAppSession(await cookies());
  if (session === "expired") return <SessionExpiredScreen />;
  if (session === "app") return <SignedInApp />;
  return children;
}
