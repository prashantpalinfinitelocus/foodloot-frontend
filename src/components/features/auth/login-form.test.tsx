import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requestOtpAction } from "@/actions/auth.actions";

import { HAPTICS } from "@/lib/utils/haptics";

import { LoginForm } from "./login-form";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

vi.mock("@/actions/auth.actions", () => ({ requestOtpAction: vi.fn() }));

const requestOtp = vi.mocked(requestOtpAction);

const vibrate = vi.fn((_pattern: VibratePattern) => true);

describe("LoginForm", () => {
  beforeEach(() => {
    requestOtp.mockReset();
    window.sessionStorage.clear();
    vibrate.mockClear();
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  });

  it("asks for a mobile number with the +91 prefix", () => {
    render(<LoginForm headingId="h" onOtpSent={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByText("+91")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get OTP" })).toBeDisabled();
  });

  it("requests an OTP and reports the resend delay", async () => {
    requestOtp.mockResolvedValue({ ok: true, data: { resendAfterSeconds: 30 } } as Awaited<
      ReturnType<typeof requestOtpAction>
    >);
    const onOtpSent = vi.fn();
    render(<LoginForm headingId="h" onOtpSent={onOtpSent} />);

    fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "98765 43210" } });
    fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));

    await waitFor(() => expect(onOtpSent).toHaveBeenCalledWith("9876543210", 30));
    expect(requestOtp).toHaveBeenCalledWith("9876543210");
    expect(events.all()).toEqual([["otp_requested", { is_resend: false }]]);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("sends the OTP to the pasted number without its +91 country code (B1-01)", async () => {
    requestOtp.mockResolvedValue({ ok: true, data: { resendAfterSeconds: 30 } } as Awaited<
      ReturnType<typeof requestOtpAction>
    >);
    render(<LoginForm headingId="h" onOtpSent={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "+91 95804 56194" } });
    expect(screen.getByLabelText("Mobile number")).toHaveValue("95804 56194");
    fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));

    await waitFor(() => expect(requestOtp).toHaveBeenCalledWith("9580456194"));
  });

  it("shows the server error when the request fails", async () => {
    requestOtp.mockResolvedValue({
      ok: false,
      error: { code: "SERVICE_ERROR", message: "Something went wrong." },
    } as Awaited<ReturnType<typeof requestOtpAction>>);
    render(<LoginForm headingId="h" defaultMobile="9876543210" onOtpSent={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));
    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument();
    expect(events.all()).toEqual([["otp_request_failed", { failure_reason: "service_error" }]]);
    expect(vibrate).toHaveBeenCalledWith([...HAPTICS.error]);
  });

  it("rejects a number that is not a valid mobile", () => {
    render(<LoginForm headingId="h" defaultMobile="1234567890" onOtpSent={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));
    expect(screen.getByText("Enter a valid 10-digit mobile number.")).toBeInTheDocument();
    expect(events.all()).toEqual([["otp_request_failed", { failure_reason: "invalid_number" }]]);
    expect(requestOtp).not.toHaveBeenCalled();
    expect(vibrate).toHaveBeenCalledWith([...HAPTICS.error]);
  });

  it("returns to the running resend countdown, without a new request, when Get OTP follows Edit", async () => {
    requestOtp.mockResolvedValue({ ok: true, data: { resendAfterSeconds: 30 } } as Awaited<
      ReturnType<typeof requestOtpAction>
    >);
    const onOtpSent = vi.fn();
    const { unmount } = render(<LoginForm headingId="h" defaultMobile="9876543210" onOtpSent={onOtpSent} />);
    fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));
    await waitFor(() => expect(onOtpSent).toHaveBeenCalledTimes(1));
    unmount();

    // The user pressed Edit, then Get OTP again straight away.
    render(<LoginForm headingId="h" defaultMobile="9876543210" onOtpSent={onOtpSent} />);
    fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));
    expect(requestOtp).toHaveBeenCalledTimes(1);
    expect(onOtpSent).toHaveBeenLastCalledWith("9876543210", expect.any(Number));
    expect(onOtpSent.mock.calls[1]?.[1]).toBeGreaterThan(25);
  });

  it("shows the wait message when the backend answers 429", async () => {
    requestOtp.mockResolvedValue({
      ok: false,
      error: { code: "TOO_MANY_ATTEMPTS", message: "Please wait 22 seconds before asking for another OTP.", retryAfterSeconds: 22 },
    } as Awaited<ReturnType<typeof requestOtpAction>>);
    render(<LoginForm headingId="h" defaultMobile="9876543210" onOtpSent={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));
    expect(await screen.findByText(/Please wait 22 seconds/)).toBeInTheDocument();
  });
});
