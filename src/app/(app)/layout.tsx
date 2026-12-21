import { cookies } from "next/headers";

import { LazyPullToRefresh } from "@/components/common/layout/lazy-pull-to-refresh";
import { SessionExpiredScreen } from "@/components/features/auth/session-expired-screen";
import { readAppSession } from "@/lib/auth/app-session";

import { SignedInApp } from "./signed-in-app";

/**
 * Every app address (`/`, `/wallet`, `/profile`…) shares this layout, so the signed-in app is mounted once and
 * moving between its screens never reloads it: the screens animate in place and the address follows along.
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const session = readAppSession(await cookies());
  return (
    <>
      {session === "expired" ? <SessionExpiredScreen /> : session === "app" ? <SignedInApp /> : children}
      {/* Phones: pull down from the top of any screen to reload it. */}
      <LazyPullToRefresh />
    </>
  );
}
