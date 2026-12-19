import { SignedInRoute, signedInRouteMetadata } from "@/app/(app)/signed-in-route";

export const metadata = signedInRouteMetadata("rewardDetail");

export default function Page() {
  return <SignedInRoute />;
}
