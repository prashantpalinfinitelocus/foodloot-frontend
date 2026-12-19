"use client";

import Image from "next/image";

import { useAssets } from "@/components/common/assets-provider";
import { cn } from "@/lib/utils/cn";

export interface BottleCapProps {
  className?: string;
  withPlus?: boolean;
}

export function BottleCap({ className, withPlus = false }: BottleCapProps) {
  const assets = useAssets();
  const asset = withPlus ? assets.capPlus : assets.cap;
  if (!asset) return null;
  const { src, width, height } = asset;

  return (
    <Image
      src={src}
      width={width}
      height={height}
      alt=""
      aria-hidden="true"
      className={cn("object-contain select-none", className)}
    />
  );
}
