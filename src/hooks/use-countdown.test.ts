import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCountdown } from "./use-countdown";

describe("useCountdown", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("counts down once a second and stops at 0", () => {
    const { result } = renderHook(() => useCountdown(3));
    expect(result.current).toMatchObject({ remaining: 3, isDone: false });

    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remaining).toBe(2);

    act(() => vi.advanceTimersByTime(5000));
    expect(result.current).toMatchObject({ remaining: 0, isDone: true });
  });

  it("restarts from a new number of seconds, including 0", () => {
    const { result } = renderHook(() => useCountdown(2));
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.isDone).toBe(true);

    act(() => result.current.restart(5));
    expect(result.current).toMatchObject({ remaining: 5, isDone: false });
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.remaining).toBe(3);

    act(() => result.current.restart(0));
    expect(result.current).toMatchObject({ remaining: 0, isDone: true });
  });
});
