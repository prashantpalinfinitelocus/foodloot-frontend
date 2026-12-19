"use client";

import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { useAppData } from "@/components/common/app-data";
import { Toast, useToast } from "@/components/ui/toast";
import { trackEvent } from "@/lib/analytics/gtag";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";
import type { VoucherScreen } from "@/types/analytics";
import type { PartnerId, Win } from "@/types/rewards";

export const COPY_FAILED_MESSAGE = "Couldn't copy – long-press to copy";

const ACTION_TEXT = "leading-[1.4] tracking-[0.02em]";

/** `copy_code_click` for one voucher. Only says which reward it is, never the code. */
export function useTrackCopy(source: VoucherScreen): (win: Win) => void {
  const { partnerById } = useAppData();
  return (win) =>
    trackEvent("copy_code_click", {
      reward_id: win.rewardId,
      partner_name: partnerById(win.partnerId).name,
      source_screen: source,
    });
}

/** The button keeps its "Copy code" label; a toast at the bottom confirms the copy (or says how else to copy). */
export function CopyCodeButton({
  win,
  source,
  className,
}: {
  win: Win;
  /** The screen it is on, for analytics. */
  source: VoucherScreen;
  className?: string;
}) {
  const trackCopy = useTrackCopy(source);
  const toast = useToast();
  const [failed, setFailed] = useState(false);

  return (
    <>
      <Button
        size="lg"
        fullWidth
        className={cn(ACTION_TEXT, className)}
        onClick={async () => {
          trackCopy(win);
          try {
            await navigator.clipboard.writeText(win.code);
          } catch {
            // Clipboard blocked (insecure context, denied permission): tell the user how else to copy.
            setFailed(true);
            toast.show(COPY_FAILED_MESSAGE);
            return;
          }
          haptic("tap");
          setFailed(false);
          toast.show("Code copied");
        }}
      >
        Copy code
      </Button>
      <Toast message={toast.message} tone={failed ? "error" : "success"} />
    </>
  );
}

/**
 * iPhones come back from the partner's page with the button still drawn as it was pressed, its border and edge gone.
 * Counts up when a touch user returns after `leave()`, so the button can be drawn afresh.
 */
function useDrawnAgainOnReturn(): { count: number; leave: () => void } {
  const [count, setCount] = useState(0);
  const left = useRef(false);
  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState !== "visible" || !left.current) return;
      left.current = false;
      setCount((current) => current + 1);
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("pageshow", onReturn);
    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("pageshow", onReturn);
    };
  }, []);
  const leave = () => {
    left.current = window.matchMedia?.("(hover: none)").matches ?? false;
  };
  return { count, leave };
}

export function RedeemLink({
  partnerId,
  win,
  source,
  label,
  className,
  variant = "secondary",
  missing = "disabled",
}: {
  partnerId: PartnerId;
  /** The voucher being redeemed and the screen it is on, for analytics. */
  win: Win | undefined;
  source: VoucherScreen;
  label?: string;
  className?: string;
  /** Red when it is the screen's only action, outlined when it sits under Copy code. */
  variant?: "primary" | "secondary";
  /** With no order link: keep the button greyed out in place (the frame always shows it) or leave it out. */
  missing?: "disabled" | "hide";
}) {
  const { partnerById, balance } = useAppData();
  const drawn = useDrawnAgainOnReturn();
  const partner = partnerById(partnerId);
  const text = label ?? `Order on ${partner.name}`;
  const classes = buttonVariants({
    variant,
    size: "lg",
    fullWidth: true,
    className: cn(
      // Pressed only where there is a real pointer: an iPhone keeps a link "pressed" after it has opened another page.
      variant === "secondary" ? "border-ink shadow-press-ink" : "active:translate-y-0 active:shadow-press",
      "transition-none [@media(hover:hover)]:active:translate-y-0.5 [@media(hover:hover)]:active:shadow-none",
      ACTION_TEXT,
      className,
    ),
  });
  // The frame always shows this button. With no valid link it stays in place, greyed out and inert: never an
  // anchor with an empty href.
  if (!/^https:\/\/\S+$/i.test(partner.redeemUrl ?? "")) {
    if (missing === "hide") return null;
    return (
      <button
        type="button"
        disabled
        className={cn(classes, variant === "secondary" && "border-ink/15 text-subtle shadow-none")}
      >
        {text}
      </button>
    );
  }
  return (
    <a
      key={drawn.count}
      href={partner.redeemUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={classes}
      onClick={() => {
        drawn.leave();
        if (!win) return;
        trackEvent("redeem_now_click", {
          reward_id: win.rewardId,
          partner_name: partner.name,
          tier: win.tier,
          points_balance: balance,
          source_screen: source,
        });
      }}
    >
      {text}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
