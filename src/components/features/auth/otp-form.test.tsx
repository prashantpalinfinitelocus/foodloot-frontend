import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requestOtpAction, verifyOtpAction } from "@/actions/auth.actions";

import { HAPTICS } from "@/lib/utils/haptics";

import { OtpForm } from "./otp-form";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

vi.mock("@/actions/auth.actions", () => ({ requestOtpAction: vi.fn(), verifyOtpAction: vi.fn() }));

const requestOtp = vi.mocked(requestOtpAction);
const verifyOtp = vi.mocked(verifyOtpAction);
type VerifyResult = Awaited<ReturnType<typeof verifyOtpAction>>;
type RequestResult = Awaited<ReturnType<typeof requestOtpAction>>;

function renderForm(overrides: Partial<Parameters<typeof OtpForm>[0]> = {}) {
  const props = {
    headingId: "h",
    mobile: "9876543210",
    resendAfterSeconds: 24,
    onEditMobile: vi.fn(),
    onVerified: vi.fn(),
    ...overrides,
  };
  render(<OtpForm {...props} />);
  return props;
}

const typeOtp = (code: string) =>
  fireEvent.change(screen.getByLabelText("Digit 1 of 6"), { target: { value: code } });

describe("OtpForm", () => {
  const vibrate = vi.fn((_pattern: VibratePattern) => true);

  beforeEach(() => {
    requestOtp.mockReset();
    verifyOtp.mockReset();
    vibrate.mockClear();
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  });

  it("shows where the code went and the resend countdown", () => {
    renderForm();
    expect(screen.getByRole("heading", { name: "Enter the OTP" })).toBeInTheDocument();
    expect(screen.getByText(/Sent to \+91 98765 43210/)).toBeInTheDocument();
    expect(screen.getByText(/Try again in/)).toHaveTextContent("Try again in 00:24");
  });

  it("lets the user go back and edit the number", () => {
    const props = renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(props.onEditMobile).toHaveBeenCalled();
  });

  it("verifies a complete code and reports whether the user is new", async () => {
    verifyOtp.mockResolvedValue({ ok: true, data: { isNewUser: true } } as VerifyResult);
    const props = renderForm();
    typeOtp("482193");
    await waitFor(() => expect(props.onVerified).toHaveBeenCalledWith(true));
    expect(events.all()).toEqual([["otp_verified", { user_type: "new", login_method: "otp" }]]);
    expect(verifyOtp).toHaveBeenCalledWith("9876543210", "482193", false);
    expect(vibrate).toHaveBeenCalledWith([...HAPTICS.success]);
  });

  it("shows the error and a pending resend while the timer runs", async () => {
    verifyOtp.mockResolvedValue({
      ok: false,
      error: { code: "OTP_INVALID", message: "That OTP is incorrect. 3 attempts left." },
    } as VerifyResult);
    renderForm();
    typeOtp("482193");
    expect(await screen.findByRole("alert")).toHaveTextContent("That OTP is incorrect. 3 attempts left.");
    expect(screen.getByRole("button", { name: /Resend in 00:24/ })).toBeDisabled();
    expect(vibrate).toHaveBeenCalledWith([...HAPTICS.error]);
  });

  it("offers a resend once the timer is done", async () => {
    requestOtp.mockResolvedValue({ ok: true, data: { resendAfterSeconds: 30 } } as RequestResult);
    renderForm({ resendAfterSeconds: 0 });
    expect(screen.getByText("Didn't get the code?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resend OTP" }));
    expect(vibrate).toHaveBeenCalledWith(HAPTICS.tap);
    await waitFor(() => expect(requestOtp).toHaveBeenCalledWith("9876543210"));
    expect(await screen.findByText(/Try again in/)).toHaveTextContent("00:30");
  });
});
