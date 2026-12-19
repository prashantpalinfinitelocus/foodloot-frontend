import Image from "next/image";

import type { AssetSource } from "@/constants/assets";
import { isSvgImage } from "@/lib/media/image-format";
import { cn } from "@/lib/utils/cn";

export interface PartnerLogoImageProps {
  logo: AssetSource;
  unoptimized?: boolean;
  /** Size, position, border and shadow of the logo circle. */
  className?: string;
}

/**
 * A partner logo in its circle. The partner SVGs are Figma exports with padding: the logo is a 55×55 circle centred
 * at (40, 38.75) in an 83×83 frame, ringed in white. Drawn as-is the logo is two thirds of its circle, so an SVG is
 * zoomed by 83/55 and shifted onto that centre (1.5 and 2.75 units, as a share of the 55-unit logo), and the circle
 * clips the padding. A PNG logo is drawn as it is.
 */
export function PartnerLogoImage({ logo, unoptimized, className }: PartnerLogoImageProps) {
  const padded = isSvgImage(logo.src);
  return (
    <span className={cn("block overflow-hidden rounded-full", className)}>
      <Image
        src={logo.src}
        width={logo.width}
        height={logo.height}
        unoptimized={unoptimized}
        alt=""
        data-padded={padded || undefined}
        className={cn("block size-full object-contain", padded && "translate-x-[2.73%] translate-y-[5%] scale-[1.509]")}
      />
    </span>
  );
}
