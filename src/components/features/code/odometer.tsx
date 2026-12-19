"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/format";

export interface OdometerProps {
  value: number;
  minDigits?: number;
  className?: string;
}

/**
 * Each digit rolls up from 0; digits further right spin through more full turns, like a counter.
 * The roll is a percentage of the strip, so it works for any digit height (80px on phones, 120px on desktop).
 */
/** How far (in % of the strip's own height) to move a strip of `steps + 1` digits so its last one shows. */
function roll(steps: number): number {
  return Math.round((steps / (steps + 1)) * 100 * 10000) / 10000;
}

export function Odometer({ value, minDigits = 5, className }: OdometerProps) {
  const digits = String(Math.max(0, Math.round(value)))
    .padStart(minDigits, "0")
    .split("")
    .map(Number);
  const [rolled, setRolled] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setRolled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <span
      role="img"
      aria-label={formatNumber(value)}
      className={cn("flex w-full justify-center gap-1.5 md:gap-[9px]", className)}
    >
      {digits.map((digit, index) => {
        const steps = index * 10 + digit;
        return (
          <span
            key={index}
            aria-hidden="true"
            className="relative h-20 max-w-[58px] flex-1 overflow-hidden rounded-2xl bg-white shadow-[0_4px_0_0_rgb(110_0_5/0.35)] md:h-[120px] md:max-w-[87px] md:rounded-3xl md:shadow-[0_6px_0_0_rgb(110_0_5/0.35)]"
          >
            <span
              data-testid="odometer-strip"
              className="flex flex-col text-center text-[3.5rem] leading-[80px] font-bold text-brand transition-transform duration-[1600ms] ease-out motion-reduce:transition-none md:text-[5.25rem] md:leading-[120px]"
              style={{ transform: `translateY(${rolled ? -roll(steps) : 0}%)` }}
            >
              {Array.from({ length: steps + 1 }, (_, n) => (
                <span key={n}>{n % 10}</span>
              ))}
            </span>
            <span className="absolute inset-x-0 top-10 h-px bg-ink/8 md:top-[60px] md:h-0.5" />
          </span>
        );
      })}
    </span>
  );
}
