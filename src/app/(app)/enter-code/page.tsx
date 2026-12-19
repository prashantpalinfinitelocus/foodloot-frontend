import { SignedInRoute, signedInRouteMetadata } from "@/app/(app)/signed-in-route";

export const metadata = signedInRouteMetadata("enterCode");

export default function Page() {
  return <SignedInRoute />;
}
