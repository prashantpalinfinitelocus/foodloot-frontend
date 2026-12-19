import { SignedInRoute, signedInRouteMetadata } from "@/app/(app)/signed-in-route";

export const metadata = signedInRouteMetadata("winDetail");

export default function Page() {
  return <SignedInRoute />;
}
