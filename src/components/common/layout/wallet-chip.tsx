"use client";

import Image from "next/image";

import { useAssets } from "@/components/common/assets-provider";
import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/format";

export interface WalletChipProps {
  balance: number;
  className?: string;
}

export function WalletChip({ balance, className }: WalletChipProps) {
  const assets = useAssets();
  return (
    <p
      role="group"
      aria-label={`Wallet balance: ${formatNumber(balance)} Points`}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-white/[0.36] pr-2.5 pl-2 text-base leading-[1.2] font-bold tracking-[-0.03em] text-white sm:h-10 sm:rounded-md sm:px-3",
        className,
      )}
    >
      {assets.wallet && (
        <Image
          src={assets.wallet.src}
          width={assets.wallet.width}
          height={assets.wallet.height}
          alt=""
          className="size-[17px] sm:size-5"
        />
      )}
      <span aria-hidden="true" className="tabular-nums">
        {formatNumber(balance)}
      </span>
    </p>
  );
}

export function WalletChipSkeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block h-9 w-24 animate-pulse rounded-lg bg-white/15 sm:h-10", className)}
    />
  );
}
