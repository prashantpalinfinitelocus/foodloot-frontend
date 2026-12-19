import { SignedInRoute, signedInRouteMetadata } from "@/app/(app)/signed-in-route";

export const metadata = signedInRouteMetadata("claim");

export default function Page() {
  return <SignedInRoute />;
}
