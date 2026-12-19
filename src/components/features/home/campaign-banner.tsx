"use client";

import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";

import { useAssets } from "@/components/common/assets-provider";
import type { AssetSource } from "@/constants/assets";
import { cn } from "@/lib/utils/cn";

const ALT = "Coke Food Loot: collect Points and redeem food rewards";

const BOX = "relative aspect-[393/159] w-full overflow-hidden bg-charcoal sm:rounded-3xl md:rounded-[28px]";
const DESKTOP_FIGMA_BOX =
  "md:aspect-auto md:h-[372px] dshort:h-[clamp(240px,calc(100dvh-613px),372px)] dxshort:h-[clamp(240px,calc(100dvh-573px),372px)] dxxshort:h-[clamp(240px,calc(100dvh-541px),372px)] dxxxshort:h-[clamp(240px,calc(100dvh-523px),372px)] dtall:h-[clamp(372px,calc(50dvh-160px),460px)]";

export function CampaignBanner({ className }: { className?: string }) {
  const { heroBanner, heroBannerDesktop } = useAssets().home;

  if (heroBanner && heroBannerDesktop) {
    return (
      <section
        aria-label="Coke Food Loot"
        className={cn(BOX, "md:aspect-[var(--banner-ratio)] md:h-auto", className)}
        style={{ "--banner-ratio": `${heroBannerDesktop.width} / ${heroBannerDesktop.height}` } as CSSProperties}
      >
        <ArtDirectedBanner mobile={heroBanner} desktop={heroBannerDesktop} />
      </section>
    );
  }

  return (
    <section aria-label="Coke Food Loot" className={cn(BOX, DESKTOP_FIGMA_BOX, className)}>
      {heroBanner && (
        <Image
          src={heroBanner.src}
          alt={ALT}
          fill
          preload
          sizes="(min-width: 768px) 1120px, 100vw"
          className="object-cover dshort:object-[50%_20%]"
        />
      )}
    </section>
  );
}

/** One picture: the browser downloads only the file for its screen (desktop from 768px wide). */
function ArtDirectedBanner({ mobile, desktop }: { mobile: AssetSource; desktop: AssetSource }) {
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({ alt: ALT, fill: true, sizes: "1120px", src: desktop.src });
  const {
    props: { srcSet: mobileSrcSet, ...rest },
  } = getImageProps({ alt: ALT, fill: true, sizes: "100vw", src: mobile.src });

  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={desktopSrcSet} sizes="1120px" />
      <img {...rest} alt={ALT} srcSet={mobileSrcSet} fetchPriority="high" className="object-cover" />
    </picture>
  );
}
