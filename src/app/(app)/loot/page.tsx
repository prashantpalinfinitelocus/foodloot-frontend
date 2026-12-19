import { SignedInRoute, signedInRouteMetadata } from "@/app/(app)/signed-in-route";

export const metadata = signedInRouteMetadata("loot");

export default function Page() {
  return <SignedInRoute />;
}
