"use client";

import { useCallback } from "react";

import { expireSessionAction } from "@/actions/auth.actions";

export function useSessionExpired(): (code: string | undefined) => boolean {
  return useCallback((code) => {
    if (code !== "SESSION_EXPIRED") return false;
    void expireSessionAction();
    return true;
  }, []);
}
