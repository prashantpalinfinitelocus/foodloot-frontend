"use client";

import { useEffect } from "react";

import { expireSessionAction } from "@/actions/auth.actions";

export function EndExpiredSession() {
  useEffect(() => {
    void expireSessionAction();
  }, []);
  return null;
}
