"use client";

import type { CSSProperties } from "react";

import Image from "next/image";

import { useAssets } from "@/components/common/assets-provider";
import { isSvgImage } from "@/lib/media/image-format";
import { cn } from "@/lib/utils/cn";

export interface FoodLootWordmarkProps {
  className?: string;
  asHeading?: boolean;
  preload?: boolean;
  /** `dark` is the red artwork for light backgrounds; `light` is the white artwork for dark ones. Both from Strapi. */
  tone?: "dark" | "light";
  style?: CSSProperties;
}

export function FoodLootWordmark({
  className,
  asHeading = false,
  preload = false,
  tone = "dark",
  style,
}: FoodLootWordmarkProps) {
  const assets = useAssets();
  // Until the white artwork is uploaded, the red one is turned white (it is a flat single-colour lock-up).
  const whiteFallback = tone === "light" && !assets.wordmarkLight;
  const wordmark = tone === "light" ? (assets.wordmarkLight ?? assets.wordmark) : assets.wordmark;
  const Tag = asHeading ? "h1" : "div";

  return (
    <Tag className={cn("w-44", className)} style={style}>
      {wordmark ? (
        <Image
          src={wordmark.src}
          width={wordmark.width}
          height={wordmark.height}
          alt="Coke Food Loot"
          preload={preload}
          unoptimized={isSvgImage(wordmark.src)}
          className={cn("h-auto w-full select-none", whiteFallback && "brightness-0 invert")}
        />
      ) : (
        <span className="sr-only">Coke Food Loot</span>
      )}
    </Tag>
  );
}
