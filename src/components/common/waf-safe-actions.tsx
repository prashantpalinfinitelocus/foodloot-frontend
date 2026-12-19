"use client";

import { publicEnv } from "@/config/env.public";
import { installWafSafeActions } from "@/lib/waf-safe/codec";

// Installed when the chunk loads, before any user interaction can start a Server Action. The flag is inlined at build time.
if (typeof window !== "undefined" && publicEnv.wafSafeActions) {
  installWafSafeActions();
}

/** Renders nothing; it exists so the root layout loads the code above. */
export function WafSafeActions() {
  return null;
}
