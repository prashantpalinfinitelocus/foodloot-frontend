import { getImageProps } from "next/image";

import { EmptyState } from "@/components/common/empty-state";
import { LegalFooter } from "@/components/common/legal-footer";
import { SearchIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import type { AssetSource } from "@/constants/assets";

/**
 * The 404 page outside the app (signed out, or a site address): the brand bar, the way home, and the legal strip.
 * It ships no JavaScript: it loads with every page of the app, as their not-found boundary, so it must stay free.
 * Plain links reload into the app, which is all a 404 needs.
 */
export function NotFoundPage({ logo }: { logo: AssetSource | null }) {
  const image = logo
    ? getImageProps({
        src: logo.src,
        width: logo.width,
        height: logo.height,
        alt: "Coca-Cola",
        priority: true,
        unoptimized: true,
      }).props
    : null;
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="flex h-16 items-center justify-center bg-charcoal md:h-20">
        <a href={ROUTES.landing} className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          {/* eslint-disable-next-line @next/next/no-img-element -- getImageProps: next/image's markup without its client script */}
          {image && <img {...image} alt="Coca-Cola" className="h-9 w-auto md:h-[41px]" />}
          <span className="sr-only">Food Loot home page</span>
        </a>
      </header>
      <main className="flex flex-1 flex-col justify-center px-5 py-16">
        <EmptyState
          icon={<SearchIcon className="size-11" />}
          title="Page not found"
          description="This link doesn't lead anywhere. It may be mistyped, or the page has moved."
          action={
            <a href={ROUTES.landing} className={buttonVariants({ size: "lg", fullWidth: true })}>
              Go to Home
            </a>
          }
        />
      </main>
      <LegalFooter />
    </div>
  );
}
