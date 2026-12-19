import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { LEGAL_ROUTES } from "@/constants/legal/routes";
import { ROUTES } from "@/constants/routes";

export default function sitemap(): MetadataRoute.Sitemap {
  return [ROUTES.landing, LEGAL_ROUTES.terms, LEGAL_ROUTES.termsOfUse].map((path) => ({
    url: new URL(path, siteConfig.url).toString(),
  }));
}
