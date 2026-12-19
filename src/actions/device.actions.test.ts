import { beforeEach, describe, expect, it, vi } from "vitest";

const { register, remove } = vi.hoisted(() => ({ register: vi.fn(), remove: vi.fn() }));
vi.mock("@/services/device.service", () => ({ registerDevice: register, removeDevice: remove }));
vi.mock("@/lib/api/server-api", () => ({ isApiError: (e: unknown) => Boolean((e as { status?: number })?.status) }));

import { registerDeviceAction, removeDeviceAction } from "./device.actions";

beforeEach(() => vi.clearAllMocks());

describe("device actions", () => {
  it("registers a trimmed token", async () => {
    register.mockResolvedValue(undefined);
    expect(await registerDeviceAction("  tok  ")).toEqual({ ok: true, data: null });
    expect(register).toHaveBeenCalledWith("tok");
  });

  it("rejects an empty or oversized token without calling the backend", async () => {
    expect((await registerDeviceAction("  ")).ok).toBe(false);
    expect((await removeDeviceAction("x".repeat(5000))).ok).toBe(false);
    expect(register).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("reports an expired session on 401 and a service error otherwise", async () => {
    register.mockRejectedValueOnce({ status: 401 });
    expect(await registerDeviceAction("t")).toMatchObject({ ok: false, error: { code: "SESSION_EXPIRED" } });
    remove.mockRejectedValueOnce(new Error("down"));
    expect(await removeDeviceAction("t")).toMatchObject({ ok: false, error: { code: "SERVICE_ERROR" } });
  });
});
