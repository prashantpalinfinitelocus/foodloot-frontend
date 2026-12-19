import { afterEach, describe, expect, it, vi } from "vitest";

import { settleWithin } from "./settle";

afterEach(() => {
  vi.useRealTimers();
});

describe("settleWithin", () => {
  it("returns the answer when it arrives in time", async () => {
    await expect(settleWithin(async () => "done", 1000, "fallback")).resolves.toBe("done");
  });

  it("returns the fallback when the request throws", async () => {
    await expect(settleWithin(() => Promise.reject(new Error("network")), 1000, "fallback")).resolves.toBe("fallback");
  });

  it("returns the fallback when no answer arrives in time", async () => {
    vi.useFakeTimers();
    const settled = settleWithin(() => new Promise<string>(() => {}), 5000, "fallback");
    await vi.advanceTimersByTimeAsync(5000);
    await expect(settled).resolves.toBe("fallback");
  });
});
