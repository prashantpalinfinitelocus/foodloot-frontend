"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { trackCta } from "@/lib/analytics/visit";

const AuthDialog = dynamic(() => import("./auth-dialog").then((mod) => mod.AuthDialog), { ssr: false });

export interface LoginButtonProps extends Omit<ButtonProps, "onClick"> {
  /** Open the log-in pop-up on its own after this many milliseconds (once per mount). */
  autoOpenAfterMs?: number;
  /** On the logged-out screen: logging in goes to Home. */
  relogin?: boolean;
}

export function LoginButton({ children = "Login", autoOpenAfterMs, relogin, ...props }: LoginButtonProps) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const touched = useRef(false);

  const show = () => {
    touched.current = true;
    setUsed(true);
    setOpen(true);
  };

  useEffect(() => {
    if (autoOpenAfterMs === undefined) return;
    const timer = window.setTimeout(() => {
      if (touched.current) return;
      touched.current = true;
      setUsed(true);
      setOpen(true);
    }, autoOpenAfterMs);
    return () => window.clearTimeout(timer);
  }, [autoOpenAfterMs]);

  return (
    <>
      <Button aria-haspopup="dialog" onClick={() => {
          trackCta("login");
          show();
        }} {...props}>
        {children}
      </Button>
      {used && <AuthDialog open={open} onClose={() => setOpen(false)} relogin={relogin} />}
    </>
  );
}
