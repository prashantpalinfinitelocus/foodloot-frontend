import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  AppDataProvider,
  CLAIM_TIMEOUT_MS,
  CLAIM_UNCONFIRMED,
  PROFILE_NOT_SAVED_MESSAGE,
  useAppData,
  type AppData,
} from "./app-data";

import { captureEvents } from "../../../tests/analytics";

const events = captureEvents();

const claimRewardAction = vi.fn();
const claimLootAction = vi.fn();
const getWinsAction = vi.fn();
const getWalletAction = vi.fn();
const updateProfileAction = vi.fn();

vi.mock("@/actions/rewards.actions", () => ({
  claimRewardAction: (...args: unknown[]) => claimRewardAction(...args),
  claimLootAction: (...args: unknown[]) => claimLootAction(...args),
  getWinsAction: (...args: unknown[]) => getWinsAction(...args),
  getRewardAction: vi.fn(),
}));
vi.mock("@/actions/wallet.actions", () => ({ getWalletAction: (...args: unknown[]) => getWalletAction(...args) }));
vi.mock("@/actions/profile.actions", () => ({ updateProfileAction: (...args: unknown[]) => updateProfileAction(...args) }));
vi.mock("@/hooks/use-session-expired", () => ({ useSessionExpired: () => () => false }));

const reward = { id: "r1", partnerId: "mcdonalds", tier: "treat", title: "10% off", points: 60 };
const win = { id: "w1", partnerId: "mcdonalds", rewardId: "r1", code: "FTM01048" };

const initial = {
  user: { mobile: "9999222200", name: "Aarav" },
  balance: 3740,
  transactions: [],
  rewards: [reward],
  catalogue: { rewards: [], page: 1, total: 0, hasMore: false },
  catalogueCounts: null,
  wins: [],
  winsPage: 1,
  winsTotal: 0,
  winsHasMore: false,
  lootClaim: null,
  loot: { unlocked: true, threshold: 100, alreadyClaimed: false, options: [] },
  homePartners: [],
  campaign: {},
  config: null,
  partners: [],
  faqs: [],
} as unknown as AppData;

const wrapper = ({ children }: { children: ReactNode }) => <AppDataProvider initial={initial}>{children}</AppDataProvider>;

beforeEach(() => {
  for (const mock of [claimRewardAction, claimLootAction, getWinsAction, getWalletAction, updateProfileAction]) mock.mockReset();
  getWalletAction.mockResolvedValue({ ok: true, data: { balance: 3680, transactions: [] } });
  getWinsAction.mockResolvedValue({ ok: true, data: { wins: [win], page: 1, total: 1, hasMore: false } });
});

describe("AppDataProvider claims whose answer is lost (B5-03)", () => {
  it("ends a claim whose answer never comes, then reloads the wins so a claim that went through shows up", async () => {
    claimRewardAction.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useAppData(), { wrapper });

    vi.useFakeTimers();
    const pending = result.current.claimReward("r1");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(CLAIM_TIMEOUT_MS);
    });
    vi.useRealTimers();

    await expect(pending).resolves.toEqual({ ok: false, code: "SERVICE_ERROR", message: CLAIM_UNCONFIRMED });
    await vi.waitFor(() => expect(result.current.wins).toEqual([win]));
    expect(result.current.balance).toBe(3680);
  });

  it("retries a lost claim under the same Idempotency-Key, so no second voucher is issued", async () => {
    claimRewardAction.mockRejectedValueOnce(new Error("Failed to fetch"));
    const { result } = renderHook(() => useAppData(), { wrapper });

    let first: Awaited<ReturnType<typeof result.current.claimReward>> | undefined;
    await act(async () => {
      first = await result.current.claimReward("r1");
    });
    expect(first).toMatchObject({ ok: false, message: CLAIM_UNCONFIRMED });

    claimRewardAction.mockResolvedValueOnce({ ok: true, data: { wins: [win], balance: 3680 } });
    await act(async () => {
      await result.current.claimReward("r1");
    });
    const [firstKey, retryKey] = (claimRewardAction.mock.calls as [string, string][]).map(([, key]) => key);
    expect(firstKey).toEqual(expect.any(String));
    expect(retryKey).toBe(firstKey);
  });

  it("ends a Loot claim whose answer is lost the same way", async () => {
    claimLootAction.mockRejectedValueOnce(new Error("Failed to fetch"));
    const { result } = renderHook(() => useAppData(), { wrapper });
    let outcome: Awaited<ReturnType<typeof result.current.claimLoot>> | undefined;
    await act(async () => {
      outcome = await result.current.claimLoot("mcdonalds");
    });
    expect(outcome).toEqual({ ok: false, code: "SERVICE_ERROR", message: CLAIM_UNCONFIRMED });
  });
});

describe("AppDataProvider profile save (B5-01)", () => {
  it("ends Save changes with a message when the request is blocked", async () => {
    updateProfileAction.mockRejectedValueOnce(new Error("An unexpected response was received from the server."));
    const { result } = renderHook(() => useAppData(), { wrapper });
    let outcome: Awaited<ReturnType<typeof result.current.updateProfile>> | undefined;
    await act(async () => {
      outcome = await result.current.updateProfile({ name: "Aarav", address: "Flat 12 <script>alert(1)</script>" });
    });
    expect(outcome).toEqual({ ok: false, message: PROFILE_NOT_SAVED_MESSAGE, fieldErrors: undefined });
  });
});

describe("AppDataProvider progress events", () => {
  it("reports the Points of a valid code from the data as it stood", () => {
    const { result } = renderHook(() => useAppData(), { wrapper });
    act(() => result.current.addPoints(20, 3760));
    expect(events.named("points_credited")).toEqual([{ points_added: 20, points_balance: 3760, code_number: 1 }]);
  });

  it("reports the progress after a claim, and nothing when it fails", async () => {
    const { result } = renderHook(() => useAppData(), { wrapper });
    claimRewardAction.mockResolvedValueOnce({ ok: false, error: { code: "SOLD_OUT", message: "" } });
    await act(async () => void (await result.current.claimReward("r1")));
    expect(events.all()).toEqual([]);

    claimRewardAction.mockResolvedValueOnce({ ok: true, data: { wins: [{ ...win, pointsPaid: 60 }], balance: 3680 } });
    await act(async () => void (await result.current.claimReward("r1")));
    expect(events.all()).toEqual([
      ["bumper_progress", { bottles_count: 0, points_balance: 3680, points_spent: 60, lifetime_points: 3740 }],
    ]);
  });
});
