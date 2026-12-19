import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { expireSessionAction, registerAction } from "@/actions/auth.actions";

import { RegisterForm } from "./register-form";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

vi.mock("@/actions/auth.actions", () => ({ registerAction: vi.fn(), expireSessionAction: vi.fn() }));

const register = vi.mocked(registerAction);
type RegisterResult = Awaited<ReturnType<typeof registerAction>>;

describe("RegisterForm", () => {
  beforeEach(() => {
    register.mockReset();
    vi.mocked(expireSessionAction).mockReset();
  });

  it("asks for a name and shows the verified number read-only", () => {
    render(<RegisterForm headingId="h" mobile="9876543210" onRegistered={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Tell us a bit about yourself" })).toBeInTheDocument();
    expect(screen.getByLabelText("Your name*")).toBeInTheDocument();
    expect(screen.getByLabelText("Mobile number")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Mobile number")).toHaveValue("98765 43210");
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms and Conditions (opens in a new tab)" })).toHaveAttribute(
      "href",
      "/terms-and-conditions",
    );
    expect(screen.getByRole("link", { name: "Privacy Policy (opens in a new tab)" })).toHaveAttribute(
      "href",
      "https://datatrust.coca-cola.com/xg/en#global-privacy-notices",
    );
  });

  it("requires a name and consent", () => {
    render(<RegisterForm headingId="h" mobile="9876543210" onRegistered={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Please confirm you're over 18 and accept the terms.")).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
    expect(events.all()).toEqual([["sign_up_start", {}]]);
  });

  it("registers the user", async () => {
    register.mockResolvedValue({ ok: true, data: null } as RegisterResult);
    const onRegistered = vi.fn();
    render(<RegisterForm headingId="h" mobile="9876543210" onRegistered={onRegistered} />);

    fireEvent.change(screen.getByLabelText("Your name*"), { target: { value: "Aarav" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(onRegistered).toHaveBeenCalled());
    expect(register).toHaveBeenCalledWith({ name: "Aarav", mobile: "9876543210", acceptedTerms: true });
    expect(events.all()).toEqual([
      ["sign_up_start", {}],
      ["sign_up_completed", { consent_given: true }],
    ]);
  });

  it("shows a server error", async () => {
    register.mockResolvedValue({
      ok: false,
      error: { code: "SERVICE_ERROR", message: "Something went wrong." },
    } as RegisterResult);
    render(<RegisterForm headingId="h" mobile="9876543210" onRegistered={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Your name*"), { target: { value: "Aarav" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument();
    expect(events.named("sign_up_completed")).toEqual([]);
  });
});
