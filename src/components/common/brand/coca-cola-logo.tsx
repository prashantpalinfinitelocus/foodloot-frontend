"use client";

import type { CSSProperties } from "react";

import Image from "next/image";

import { useAssets } from "@/components/common/assets-provider";
import { cn } from "@/lib/utils/cn";

export interface CocaColaLogoProps {
  tone?: "white" | "red";
  className?: string;
  style?: CSSProperties;
}

export function CocaColaLogo({ tone = "white", className, style }: CocaColaLogoProps) {
  const logo = useAssets().logo;
  if (!logo) return null;
  const { src, width, height } = logo;
  if (tone === "white") {
    return (
      <Image
        src={src}
        width={width}
        height={height}
        unoptimized
        alt="Coca-Cola"
        style={style}
        className={cn("h-8 w-auto sm:h-9", className)}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label="Coca-Cola"
      style={{
        ...style,
        aspectRatio: `${width} / ${height}`,
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
      }}
      className={cn(
        "inline-block h-8 bg-brand [mask-size:contain] [mask-repeat:no-repeat] sm:h-9",
        className,
      )}
    />
  );
}
