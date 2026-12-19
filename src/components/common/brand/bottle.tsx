"use client";

import type { CSSProperties } from "react";

import Image from "next/image";

import { useAssets } from "@/components/common/assets-provider";
import { cn } from "@/lib/utils/cn";

export interface BottleProps {
  className?: string;
  variant?: "straight" | "hero" | "no-bg";
  preload?: boolean;
  coverLabel?: boolean;
  style?: CSSProperties;
}

export function Bottle({
  className,
  variant = "straight",
  preload = false,
  coverLabel = true,
  style,
}: BottleProps) {
  const assets = useAssets();
  const asset = variant === "hero" ? assets.bottleHero : variant === "no-bg" ? assets.bottleNoBg : assets.bottle;
  if (!asset) return null;
  const { src, width, height } = asset;

  return (
    <div className={cn("relative inline-block", className)} style={style}>
      {/* One layout for a PNG or an SVG upload, so swapping the format never moves the bottle. */}
      <Image
        src={src}
        width={width}
        height={height}
        alt=""
        aria-hidden="true"
        preload={preload}
        className={cn(
          "object-contain select-none block",
          variant === "no-bg" ? "h-full w-full" : "h-full w-auto max-w-none",
        )}
      />
      {variant === "straight" && coverLabel && (
        <div
          className="absolute inset-0 bg-charcoal pointer-events-none"
          style={{
            clipPath: "polygon(20% 25%, 80% 25%, 80% 75%, 20% 75%)",
          }}
        />
      )}
    </div>
  );
}
