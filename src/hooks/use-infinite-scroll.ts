"use client";

import { useCallback, useEffect, useRef } from "react";

export interface InfiniteScrollOptions {
  onReachEnd: () => void;
  enabled: boolean;
  resetKey?: unknown;
  rootMargin?: string;
}

export function useInfiniteScroll({ onReachEnd, enabled, resetKey, rootMargin = "400px 0px" }: InfiniteScrollOptions) {
  const callback = useRef(onReachEnd);
  useEffect(() => {
    callback.current = onReachEnd;
  });

  const observer = useRef<IntersectionObserver | null>(null);
  useEffect(() => () => observer.current?.disconnect(), []);

  return useCallback(
    (node: Element | null) => {
      observer.current?.disconnect();
      observer.current = null;
      if (!node || !enabled || typeof IntersectionObserver === "undefined") return;
      observer.current = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) callback.current();
        },
        { rootMargin },
      );
      observer.current.observe(node);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resetKey only forces a fresh observer
    [enabled, resetKey, rootMargin],
  );
}
