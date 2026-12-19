"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";

export function useToast(duration = 2200) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const show = useCallback(
    (text: string) => {
      setMessage(text);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(null), duration);
    },
    [duration],
  );

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  return { message, show };
}

export function Toast({
  message,
  className,
  tone = "success",
}: {
  message: string | null;
  className?: string;
  /** `error` drops the check mark: the message reports something that did not work. */
  tone?: "success" | "error";
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-[calc(2rem+var(--safe-bottom))] z-50 flex justify-center px-5",
        className,
      )}
    >
      {message && (
        <p className="flex w-full max-w-md animate-pop-bottom items-center gap-3 rounded-2xl bg-[#111111] p-4 text-base leading-[1.4] font-semibold text-white shadow-[0_4px_12px_rgba(0,0,0,0.25)]">
          {tone === "success" && <CheckIcon className="size-[22px]" strokeWidth={2.2} />}
          {message}
        </p>
      )}
    </div>
  );
}
