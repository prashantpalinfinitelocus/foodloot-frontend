"use client";

import { useCallback, useEffect, useState } from "react";

const secondsLeft = (endsAt: number) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));

export function useCountdown(seconds: number) {
  const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    const id = window.setInterval(() => {
      const left = secondsLeft(endsAt);
      setRemaining(left);
      if (left === 0) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const restart = useCallback(
    (next = seconds) => {
      const time = Math.max(0, next);
      setRemaining(time);
      setEndsAt(Date.now() + time * 1000);
    },
    [seconds],
  );

  return { remaining, isDone: remaining === 0, restart };
}
