"use client";

import { useEffect, useEffectEvent, useRef } from "react";

/**
 * Runs `track` once each time `key` changes to a new value; null waits (the dialog is closed, the data is on its way).
 * Re-renders and React's development double effects never run it twice.
 */
export function useTrackOnce(key: string | null, track: () => void): void {
  const tracked = useRef<string | null>(null);
  const run = useEffectEvent(track);
  useEffect(() => {
    if (tracked.current === key) return;
    tracked.current = key;
    if (key !== null) run();
  }, [key]);
}
