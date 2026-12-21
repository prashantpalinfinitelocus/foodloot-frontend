import type { Metadata, Viewport } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import { headers } from "next/headers";
import { connection } from "next/server";

import { AssetsProvider } from "@/components/common/assets-provider";
import { WafSafeActions } from "@/components/common/waf-safe-actions";
import { publicEnv } from "@/config/env.public";
import { siteConfig } from "@/config/site";
import { analyticsBootstrap } from "@/lib/analytics/bootstrap";
import { getAssets } from "@/services/media.service";

import "@/styles/globals.css";

// `latin-ext` carries the rupee sign (U+20B9): without it the browser draws ₹ from a system font that doesn't
// match the text around it. Its unicode-range means the file only loads on pages that use one of its characters.
const bodyFont = Montserrat({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});

const headlineFont = Playfair_Display({
  variable: "--font-headline",
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800", "900"],
});

const analyticsScript = analyticsBootstrap(publicEnv.analytics);

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#262626",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const assets = await getAssets();

  return (
    <html
      lang={siteConfig.locale}
      data-brand-fonts={publicEnv.brandFonts || undefined}
      className={`${bodyFont.variable} ${headlineFont.variable} h-full antialiased`}
    >
      <head>
        {/* Only when the licensed font files are deployed (NEXT_PUBLIC_BRAND_FONTS=true), so a missing file never costs a request. */}
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        {publicEnv.brandFonts && <link rel="stylesheet" href="/fonts/brand-fonts.css" />}
        {/* A plain inline script: it runs before the app does, and next/script would add its own code to every page. */}
        {analyticsScript && <script id="analytics" nonce={nonce} dangerouslySetInnerHTML={{ __html: analyticsScript }} />}
      </head>
      <body className="flex min-h-full flex-col">
        <WafSafeActions />
        <AssetsProvider assets={assets}>{children}</AssetsProvider>
      </body>
    </html>
  );
}
