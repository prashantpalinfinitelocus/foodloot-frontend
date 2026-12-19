"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/format";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const MIN_DRUMS = 5;

/** Splits a balance into drum digits, flagging the leading zeros the design greys out. */
export function odometerDigits(value: number, minDrums = MIN_DRUMS) {
  const text = String(Math.max(0, Math.floor(value))).padStart(minDrums, "0");
  const first = text.search(/[1-9]/);
  const firstSignificant = first === -1 ? text.length - 1 : first;
  return [...text].map((digit, index) => ({ digit: Number(digit), dim: index < firstSignificant }));
}

const digitFace =
  "grid h-14 w-10 place-items-center text-[2.5rem] leading-none font-extrabold [-webkit-text-stroke:1.25px_#111] [paint-order:stroke_fill]";

/** `animate={false}` shows the balance at once (the Claimed tab); otherwise the drums roll up from 0. */
export function PointsOdometer({ value, className, animate = true }: { value: number; className?: string; animate?: boolean }) {
  const [rolled, setRolled] = useState(!animate);
  useEffect(() => {
    if (!animate) return;
    // Two frames: the drums must paint at 0 first, or the roll is skipped when this mounts from a click.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setRolled(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  return (
    <p
      role="group"
      aria-label={`${formatNumber(value)} Points`}
      className={cn("flex items-center gap-2.5 md:flex-col md:gap-3", className)}
    >
      <span
        aria-hidden="true"
        className="flex gap-1 rounded-xl border border-white/16 md:[zoom:1.25] bg-gradient-to-b from-[#444] to-[#151515] p-1.5 shadow-[0_6px_14px_rgb(0_0_0/0.45),inset_0_2px_4px_rgb(0_0_0/0.6)]"
      >
        {odometerDigits(value).map(({ digit, dim }, index) => (
          <span
            key={index}
            className="relative h-14 w-10 overflow-hidden rounded-md border-[1.5px] border-[#111] bg-[linear-gradient(to_bottom,#9e9e9e,#fff_22%,#fff_78%,#9e9e9e)]"
          >
            <span
              className="absolute inset-x-0 top-0 flex flex-col transition-transform duration-[1200ms] ease-out"
              style={{ transform: `translateY(-${(rolled ? digit : 0) * 3.5}rem)`, transitionDelay: `${index * 80}ms` }}
            >
              {DIGITS.map((face) => (
                <span
                  key={face}
                  className={cn(
                    digitFace,
                    dim ? "text-brand/22 [-webkit-text-stroke-color:rgb(17_17_17/0.25)]" : "text-brand [text-shadow:1.5px_1.5px_0_#111]",
                  )}
                >
                  {face}
                </span>
              ))}
            </span>
            <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.28),transparent_30%,transparent_70%,rgb(0_0_0/0.28))]" />
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="text-xs leading-[1.2] font-bold tracking-[0.08em] text-white/80 uppercase md:text-[15px]"> Points</span>
    </p>
  );
}
