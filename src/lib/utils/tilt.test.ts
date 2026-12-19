import { afterEach, describe, expect, it, vi } from "vitest";

import { requestTiltPermission, subscribeTilt } from "./tilt";

class FakeOrientationEvent extends Event {
  constructor(
    public beta: number | null,
    public gamma: number | null,
  ) {
    super("deviceorientation");
  }
}

afterEach(() => {
  Reflect.deleteProperty(window, "DeviceOrientationEvent");
});

describe("subscribeTilt", () => {
  it("reports gravity down the screen for an upright phone, then sideways when it turns, until unsubscribed", () => {
    const onGravity = vi.fn();
    const stop = subscribeTilt(onGravity);

    window.dispatchEvent(new FakeOrientationEvent(90, 0));
    expect(onGravity.mock.lastCall?.[0].y).toBeCloseTo(1);

    window.dispatchEvent(new FakeOrientationEvent(0, 90));
    expect(onGravity.mock.lastCall?.[0].x).toBeCloseTo(1);

    stop();
    window.dispatchEvent(new FakeOrientationEvent(-90, 0));
    expect(onGravity).toHaveBeenCalledTimes(2);
  });

  it("ignores readings from a device with no tilt sensor", () => {
    const onGravity = vi.fn();
    const stop = subscribeTilt(onGravity);
    window.dispatchEvent(new FakeOrientationEvent(null, null));
    expect(onGravity).not.toHaveBeenCalled();
    stop();
  });
});

describe("requestTiltPermission", () => {
  it("asks iOS for motion access", () => {
    const requestPermission = vi.fn(() => Promise.resolve("granted" as const));
    Object.defineProperty(window, "DeviceOrientationEvent", {
      value: Object.assign(class {}, { requestPermission }),
      configurable: true,
    });
    requestTiltPermission();
    expect(requestPermission).toHaveBeenCalledOnce();
  });

  it("does nothing, and never throws, where no permission is needed or it's refused", () => {
    Object.defineProperty(window, "DeviceOrientationEvent", { value: class {}, configurable: true });
    expect(() => requestTiltPermission()).not.toThrow();
    const requestPermission = vi.fn(() => Promise.reject(new Error("denied")));
    Object.defineProperty(window, "DeviceOrientationEvent", {
      value: Object.assign(class {}, { requestPermission }),
      configurable: true,
    });
    expect(() => requestTiltPermission()).not.toThrow();
  });
});
