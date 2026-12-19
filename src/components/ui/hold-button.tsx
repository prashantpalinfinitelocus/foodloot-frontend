"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export interface HoldButtonProps {
  onConfirm: () => void;
  children: ReactNode;
  duration?: number;
  disabled?: boolean;
  busy?: boolean;
  busyLabel?: string;
  /** `loot` sets the label in the display face, as on the Loot claim bar. */
  variant?: "default" | "loot";
  className?: string;
}

/** Figma: holding fills the bar over 1.2s, linear ("State=Held", Smart animate). */
export function HoldButton({
  onConfirm,
  children,
  duration = 1200,
  disabled = false,
  busy = false,
  busyLabel = "Claiming",
  variant = "default",
  className,
}: HoldButtonProps) {
  const [progress, setProgress] = useState(0);
  const frame = useRef<number | null>(null);
  const startedAt = useRef<number | null>(null);
  const confirmed = useRef(false);

  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    startedAt.current = null;
    if (!confirmed.current) setProgress(0);
  };

  const start = () => {
    if (disabled || busy || frame.current !== null) return;
    confirmed.current = false;
    const tick = (now: number) => {
      startedAt.current ??= now;
      const next = Math.min(1, (now - startedAt.current) / duration);
      setProgress(next);
      if (next >= 1) {
        confirmed.current = true;
        frame.current = null;
        startedAt.current = null;
        onConfirm();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
      event.preventDefault();
      start();
    }
  };
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") stop();
  };

  return (
    <button
      type="button"
      disabled={disabled}
      aria-busy={busy || undefined}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onContextMenu={(event) => event.preventDefault()}
      className={cn(
        "group relative isolate inline-flex h-[60px] w-full touch-none items-center justify-center gap-2 overflow-hidden rounded-2xl bg-brand px-4 text-base font-bold text-white uppercase shadow-[0_4px_0_0_#b80008] select-none",
        variant === "loot" ? "font-display tracking-[0.06em] lining-nums" : "tracking-[0.06em]",
        "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink",
        "disabled:bg-disabled disabled:text-subtle disabled:shadow-none",
        className,
      )}
    >
      <span
        aria-hidden="true"
        data-testid="hold-fill"
        className="absolute inset-x-0 top-0 -z-10 h-full bg-[#190200] group-disabled:hidden"
        style={{ transform: `translateY(calc(${1 - progress} * (100% - 1px)))` }}
      >
        <span
          className={cn(
            "absolute inset-x-[-4px] -top-[5px] h-2.5 bg-[radial-gradient(circle_at_5px_5px,#fff_4.5px,transparent_5px)] bg-[length:12px_10px] bg-repeat-x",
            progress >= 1 && "opacity-0",
          )}
        />
      </span>
      {busy ? (
        <>
          <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
