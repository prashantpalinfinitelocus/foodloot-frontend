import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { istDay, recalledTriesLeft } from "@/lib/utils/code-tries";

import { CONFIRM_POLL, CodeEntryForm } from "./code-entry-form";
import { POPPED_MS, TOTAL_MS } from "./points-popped";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

const submitCodeAction = vi.fn();
const checkCodeAction = vi.fn();
const getCodeAllowanceAction = vi.fn();
const addPoints = vi.fn();
const open = vi.fn();
const onSessionExpired = vi.fn();

vi.mock("@/actions/code.actions", () => ({
  submitCodeAction: (...args: unknown[]) => submitCodeAction(...args),
  checkCodeAction: (...args: unknown[]) => checkCodeAction(...args),
  getCodeAllowanceAction: (...args: unknown[]) => getCodeAllowanceAction(...args),
}));
vi.mock("@/components/common/app-data", () => ({ useAppData: () => ({ addPoints, balance: 100, user: { mobile: "9999222200" } }) }));
vi.mock("@/components/common/app-view", () => ({ useAppView: () => ({ open }) }));
vi.mock("@/hooks/use-session-expired", () => ({ useSessionExpired: () => onSessionExpired }));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  window.localStorage.clear();
  submitCodeAction.mockReset();
  checkCodeAction.mockReset();
  // The backend has nothing to add unless a test says so: the allowance answers "5 tries, entry open".
  getCodeAllowanceAction.mockReset().mockResolvedValue({ ok: true, data: { validUsed: 0, triesLeft: 5 } });
  addPoints.mockReset();
  open.mockReset();
  onSessionExpired.mockReset().mockReturnValue(false);
});

afterEach(() => {
  vi.useRealTimers();
});

const vibrate = vi.fn(() => true);
Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
beforeEach(() => vibrate.mockClear());

const fail = (code: string, message = `server says ${code}`, triesLeft?: number, retryAfterSeconds?: number) => ({
  ok: false,
  error: {
    code,
    message,
    ...(triesLeft === undefined ? {} : { triesLeft }),
    ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
  },
});

async function submit(code = "7KQ29XLMA4") {
  render(<CodeEntryForm headingId="h" />);
  await userEvent.type(screen.getByRole("textbox", { name: "Unique code" }), code);
  await userEvent.click(screen.getByRole("button", { name: "Submit" }));
}

describe("CodeEntryForm editing", () => {
  it("keeps the cursor where a letter was typed in the middle, even when the letter is cleaned up", async () => {
    const user = userEvent.setup();
    render(<CodeEntryForm headingId="h" />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Unique code" });
    await user.type(input, "QIJSHH");

    await user.type(input, "x", { initialSelectionStart: 2, initialSelectionEnd: 2 });
    await act(async () => {});

    expect(input).toHaveValue("QIXJSHH");
    expect([input.selectionStart, input.selectionEnd]).toEqual([3, 3]);
  });
});

describe("CodeEntryForm", () => {
  it("keeps Submit disabled until a code is typed", async () => {
    render(<CodeEntryForm headingId="h" />);
    const field = screen.getByRole("textbox", { name: "Unique code" });

    expect(field).toHaveAttribute("placeholder", "Enter the unique code");
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    await userEvent.type(field, "7KQ");
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
  });

  it("shows the sample code as the placeholder in guide mode", () => {
    render(<CodeEntryForm headingId="h" guide />);
    expect(screen.getByRole("textbox", { name: "Unique code" })).toHaveAttribute("placeholder", "7KQ29XLMA4");
  });

  it("sends the code with an idempotency key", async () => {
    submitCodeAction.mockResolvedValue(fail("INVALID"));
    await submit();
    expect(submitCodeAction).toHaveBeenCalledWith("7KQ29XLMA4", expect.any(String));
  });

  it("explains an invalid code and lets the user fix it", async () => {
    submitCodeAction.mockResolvedValue(fail("INVALID"));
    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("That code isn't valid. Check it and try again.");
    const field = screen.getByRole("textbox", { name: "Unique code" });
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toBeEnabled();

    await userEvent.type(field, "{Backspace}");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    ["ALREADY_USED", "server says ALREADY_USED"],
    ["SERVICE_ERROR", "server says SERVICE_ERROR"],
    ["INELIGIBLE", "server says INELIGIBLE"],
  ])("shows the server message for %s and allows a retry", async (code, text) => {
    submitCodeAction.mockResolvedValue(fail(code));
    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(text);
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
  });

  it("shows the tries left after a wrong code and keeps the field open", async () => {
    submitCodeAction.mockResolvedValue(fail("INVALID", "x", 3));
    await submit();

    expect(screen.getByRole("alert")).toHaveTextContent("That code isn’t valid. 3 of 5 tries left today.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeEnabled();
  });

  it("warns that the 5th wrong try leaves none", async () => {
    submitCodeAction.mockResolvedValue(fail("INVALID", "x", 0));
    await submit();

    expect(screen.getByRole("alert")).toHaveTextContent("5 wrong tries. You can enter codes again tomorrow.");
    // E1b: SUBMIT is off, and the 5th wrong try is remembered, so the screen stays locked (E3) for the rest of the day.
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox", { name: "Unique code" }), "{Backspace}");
    expect(screen.getByRole("alert")).toHaveTextContent("5 wrong tries. You can enter codes again tomorrow.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeDisabled();
  });

  it("locks and clears the form for today after 5 wrong tries", async () => {
    submitCodeAction.mockResolvedValue(fail("LOCKED", "x", 0));
    await submit();

    expect(screen.getByRole("alert")).toHaveTextContent("5 wrong tries. You can enter codes again tomorrow.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Unique code" })).toHaveValue("");
  });

  it("reuses the idempotency key when retrying after a service error", async () => {
    submitCodeAction.mockResolvedValue(fail("SERVICE_ERROR"));
    await submit();
    await screen.findByRole("alert");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));

    const [first, second] = submitCodeAction.mock.calls;
    expect(second?.[1]).toBe(first?.[1]);
  });

  it("locks the form while a code is still confirming", async () => {
    submitCodeAction.mockResolvedValue(fail("PENDING"));
    await submit();

    expect(await screen.findByRole("status")).toHaveTextContent("Still confirming. Don't re-enter it.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Unique code" })).toHaveValue("7KQ29XLMA4");
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
  });

  describe("while a code is still confirming (E6)", () => {
    const ok = { ok: true, data: { pointsAdded: 410, newBalance: 7620, lootUnlocked: false } };

    async function confirming() {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      submitCodeAction.mockResolvedValue(fail("PENDING"));
      await submit();
      await screen.findByRole("status");
    }

    it("polls under the same Idempotency-Key and celebrates when the code is confirmed", async () => {
      checkCodeAction.mockResolvedValueOnce(fail("PENDING")).mockResolvedValueOnce(ok);
      await confirming();
      const key = submitCodeAction.mock.calls[0]?.[1];

      await act(() => vi.advanceTimersByTimeAsync(CONFIRM_POLL.intervalMs));
      expect(checkCodeAction).toHaveBeenCalledWith(key);
      expect(addPoints).not.toHaveBeenCalled();

      await act(() => vi.advanceTimersByTimeAsync(CONFIRM_POLL.intervalMs));
      expect(await screen.findByText("+410")).toBeInTheDocument();
      expect(addPoints).toHaveBeenCalledWith(410, 7620);
      expect(screen.queryByRole("status", { name: "" })).not.toHaveTextContent("Still confirming");
    });

    it("shows the refusal when the check ends in one", async () => {
      checkCodeAction.mockResolvedValue(fail("ALREADY_USED"));
      await confirming();

      await act(() => vi.advanceTimersByTimeAsync(CONFIRM_POLL.intervalMs));
      expect(await screen.findByRole("alert")).toHaveTextContent("server says ALREADY_USED");
      expect(screen.getByRole("textbox", { name: "Unique code" })).toBeEnabled();
    });

    it("stops polling after a minute and promises the Points will follow", async () => {
      checkCodeAction.mockResolvedValue(fail("PENDING"));
      await confirming();

      await act(() => vi.advanceTimersByTimeAsync(CONFIRM_POLL.maxMs + CONFIRM_POLL.intervalMs));
      expect(screen.getByRole("status")).toHaveTextContent("We'll add your Points as soon as your code is confirmed");
      const calls = checkCodeAction.mock.calls.length;
      expect(calls).toBeGreaterThanOrEqual(CONFIRM_POLL.maxMs / CONFIRM_POLL.intervalMs - 1);

      await act(() => vi.advanceTimersByTimeAsync(CONFIRM_POLL.maxMs));
      expect(checkCodeAction).toHaveBeenCalledTimes(calls);
    });
  });

  it("locks and clears the form when codes are not allowed", async () => {
    submitCodeAction.mockResolvedValue(fail("NOT_ALLOWED"));
    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("server says NOT_ALLOWED");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeDisabled();
  });

  it("hands the daily limit to Home, where its sheet rises (Figma E4)", async () => {
    submitCodeAction.mockResolvedValue(fail("DAILY_LIMIT"));
    await submit();

    expect(open).toHaveBeenCalledWith("home", "daily-limit");
    expect(await screen.findByRole("alert")).toHaveTextContent("You've used today's codes.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeDisabled();
  });

  it("hands an expired session to the session handler", async () => {
    onSessionExpired.mockReturnValue(true);
    submitCodeAction.mockResolvedValue(fail("SESSION_EXPIRED"));
    await submit();

    expect(onSessionExpired).toHaveBeenCalledWith("SESSION_EXPIRED");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("celebrates the Points, counts up the total, then goes home", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    submitCodeAction.mockResolvedValue({
      ok: true,
      data: { pointsAdded: 410, newBalance: 7620, lootUnlocked: false },
    });
    await submit();

    expect(await screen.findByText("+410")).toBeInTheDocument();
    expect(screen.getByText("Points added")).toBeInTheDocument();
    expect(addPoints).toHaveBeenCalledWith(410, 7620);

    act(() => vi.advanceTimersByTime(POPPED_MS));
    expect(screen.getByText("You've got")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "7,620" })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(TOTAL_MS));
    expect(open).toHaveBeenCalledWith("home");
  });

  it("goes back Home from the celebration, sliding as in Figma", async () => {
    submitCodeAction.mockResolvedValue({ ok: true, data: { pointsAdded: 410, newBalance: 7620, lootUnlocked: false } });
    await submit();

    await userEvent.click(await screen.findByRole("button", { name: "Back" }));
    expect(open).toHaveBeenCalledWith("home");
  });
  it.each(["INVALID", "ALREADY_USED", "NOT_ALLOWED", "DAILY_LIMIT", "SERVICE_ERROR"])(
    "buzzes an error when the code is refused (%s)",
    async (code) => {
      submitCodeAction.mockResolvedValue(fail(code));
      await submit();
      await vi.waitFor(() => expect(vibrate).toHaveBeenCalledWith([36, 50, 36]));
    },
  );

  it("doesn't buzz while a code is still confirming", async () => {
    submitCodeAction.mockResolvedValue(fail("PENDING"));
    await submit();
    await screen.findByRole("status");
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("buzzes success when the code is accepted", async () => {
    submitCodeAction.mockResolvedValue({ ok: true, data: { pointsAdded: 410, newBalance: 7620, lootUnlocked: false } });
    await submit();
    await screen.findByText("+410");
    expect(vibrate).toHaveBeenCalledWith([18, 60, 28]);
  });

  it("takes only letters and digits, upper-case, at most 10, however they arrive", async () => {
    render(<CodeEntryForm headingId="h" />);
    const field = screen.getByRole("textbox", { name: "Unique code" });
    await userEvent.type(field, "<script>alert(1)"); // nosemgrep: unknown-value-with-script-tag -- unit test typing hostile input into a field
    expect(field).toHaveValue("SCRIPTALER");
    await userEvent.clear(field);
    await userEvent.click(field);
    await userEvent.paste("ab12-cd34 ef56!");
    expect(field).toHaveValue("AB12CD34EF");
  });

  it("shows an inline error, not a crashed page, when the server action cannot be reached or is blocked", async () => {
    submitCodeAction.mockRejectedValue(new Error("An unexpected response was received from the server."));
    await submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't validate your code. Try again later.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeEnabled();
  });

  it("has no Where's my code? link under the field, as in Figma", () => {
    render(<CodeEntryForm headingId="h" />);
    expect(screen.queryByRole("button", { name: "Where's my code?" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Where's my code?" })).toBeNull();
  });

  it("opens locked, with the field disabled, when today's tries were already used up", async () => {
    window.localStorage.setItem("fl:code-tries:9999222200", JSON.stringify({ day: istDay(), triesLeft: 0 }));
    getCodeAllowanceAction.mockResolvedValue({ ok: true, data: { triesLeft: 0, retryAfterSeconds: 86_400 } });
    render(<CodeEntryForm headingId="h" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("5 wrong tries. You can enter codes again tomorrow.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeDisabled();
  });

  it("learns of a 24 hour block set on another device, and says how long is left", async () => {
    getCodeAllowanceAction.mockResolvedValue({ ok: true, data: { triesLeft: 0, retryAfterSeconds: 5 * 3600 - 10 } });
    render(<CodeEntryForm headingId="h" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("You can enter codes again tomorrow.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeDisabled();
  });

  it("opens the form again once the backend says the block has ended", async () => {
    window.localStorage.setItem("fl:code-tries:9999222200", JSON.stringify({ day: istDay(), triesLeft: 0 }));
    render(<CodeEntryForm headingId="h" />); // the allowance default: 5 tries, entry open
    await vi.waitFor(() => expect(screen.getByRole("textbox", { name: "Unique code" })).toBeEnabled());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the lock past midnight: the 24 hours run from the 5th try", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-10T18:00:00Z")); // 23:30 IST
    submitCodeAction.mockResolvedValue(fail("INVALID", "x", 0, 86_400));
    await submit();
    vi.setSystemTime(new Date("2026-12-10T19:00:00Z")); // 00:30 IST, the next day
    getCodeAllowanceAction.mockResolvedValue({ ok: true, data: { triesLeft: 0, retryAfterSeconds: 82_800 } });
    expect(recalledTriesLeft("9999222200")).toBe(0);
  });

  it("counts an already-used or ineligible code as a try", async () => {
    submitCodeAction.mockResolvedValue(fail("ALREADY_USED", "This code has already been used.", 3));
    await submit();
    expect(screen.getByRole("alert")).toHaveTextContent("This code has already been used. 3 of 5 tries left today.");
    expect(window.localStorage.getItem("fl:code-tries:9999222200")).toContain('"triesLeft":3');
  });

  it("warns before typing when one try is left, and remembers the lock after the 5th wrong try", async () => {
    window.localStorage.setItem("fl:code-tries:9999222200", JSON.stringify({ day: istDay(), triesLeft: 1 }));
    submitCodeAction.mockResolvedValue(fail("LOCKED"));
    await submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("5 wrong tries.");
    expect(window.localStorage.getItem("fl:code-tries:9999222200")).toContain('"triesLeft":0');
  });

  it("shows the last-try warning on open", async () => {
    window.localStorage.setItem("fl:code-tries:9999222200", JSON.stringify({ day: istDay(), triesLeft: 1 }));
    getCodeAllowanceAction.mockResolvedValue({ ok: true, data: { triesLeft: 1 } });
    render(<CodeEntryForm headingId="h" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Only 1 try left today.");
    expect(screen.getByRole("textbox", { name: "Unique code" })).toBeEnabled();
  });

  describe("analytics", () => {
    it("reports the submit, then its result with today's counts, never the code", async () => {
      getCodeAllowanceAction.mockResolvedValue({ ok: true, data: { validUsed: 1, triesLeft: 4 } });
      submitCodeAction.mockResolvedValue(fail("INVALID", "no", 3));
      await submit();
      expect(events.all()).toEqual([
        ["code_submit", { codes_submitted_today: 3, points_balance: 100 }],
        ["code_validation_result", { result: "invalid", tries_left: 3, valid_codes_today: 1 }],
      ]);
      expect(JSON.stringify(events.all())).not.toContain("7KQ29XLMA4");
    });

    it("counts an accepted code among today's valid ones", async () => {
      submitCodeAction.mockResolvedValue({ ok: true, data: { pointsAdded: 10, newBalance: 110, lootUnlocked: false } });
      await submit();
      expect(events.named("code_validation_result")).toEqual([{ result: "valid", tries_left: 5, valid_codes_today: 1 }]);
    });

    it("leaves today's counts out while the backend hasn't given them", async () => {
      getCodeAllowanceAction.mockRejectedValue(new Error("offline"));
      submitCodeAction.mockResolvedValue(fail("SERVICE_ERROR"));
      await submit();
      expect(events.all()).toEqual([
        ["code_submit", { points_balance: 100 }],
        ["code_validation_result", { result: "error" }],
      ]);
    });

    it("reports a code still being confirmed once, when the user leaves", async () => {
      submitCodeAction.mockResolvedValue(fail("PENDING"));
      checkCodeAction.mockResolvedValue(fail("PENDING"));
      const { unmount } = render(<CodeEntryForm headingId="h" />);
      await userEvent.type(screen.getByRole("textbox", { name: "Unique code" }), "7KQ29XLMA4");
      await userEvent.click(screen.getByRole("button", { name: "Submit" }));
      expect(events.named("code_validation_result")).toEqual([]);
      unmount();
      expect(events.named("code_validation_result")).toEqual([expect.objectContaining({ result: "confirming" })]);
    });
  });
});
