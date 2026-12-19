import { SignedInRoute, signedInRouteMetadata } from "@/app/(app)/signed-in-route";

export const metadata = signedInRouteMetadata("faqs");

export default function Page() {
  return <SignedInRoute />;
}
