import { describe, expect, it } from "vitest";

import { PUSH_SERVICE_WORKER } from "./service-worker";

describe("push service worker", () => {
  it("is valid JavaScript that shows pushes and opens their link on click", () => {
    expect(() => new Function(PUSH_SERVICE_WORKER)).not.toThrow();
    expect(PUSH_SERVICE_WORKER).toContain('addEventListener("push"');
    expect(PUSH_SERVICE_WORKER).toContain("fcmOptions");
    expect(PUSH_SERVICE_WORKER).toContain("notificationclick");
  });
});
