import { SignedInRoute, signedInRouteMetadata } from "@/app/(app)/signed-in-route";

export const metadata = signedInRouteMetadata("whereIsMyCode");

export default function Page() {
  return <SignedInRoute />;
}
