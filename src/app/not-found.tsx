import type { Metadata } from "next";

import { NotFoundPage } from "@/components/features/not-found/not-found-page";
import { getAssets } from "@/services/media.service";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default async function NotFound() {
  const { logo } = await getAssets();
  return <NotFoundPage logo={logo} />;
}
