import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { finishIntroAction, verifyOtpAction } from "@/actions/auth.actions";

import { AuthDialog } from "./auth-dialog";

vi.mock("@/actions/auth.actions", () => ({
  requestOtpAction: vi.fn(),
  verifyOtpAction: vi.fn(),
  registerAction: vi.fn(),
  expireSessionAction: vi.fn(),
  finishIntroAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

beforeAll(() => {
  // jsdom has no matchMedia; the intro checks it for reduced motion.
  window.matchMedia ??= ((query: string) =>
    ({ matches: true, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as MediaQueryList);
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

describe("AuthDialog", () => {
  it("opens on the log-in step", () => {
    render(<AuthDialog open onClose={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Privacy Policy/ })).toBeInTheDocument();
  });

  it("plays the intro over the whole page, outside any transformed ancestor", async () => {
    vi.mocked(verifyOtpAction).mockResolvedValue({ ok: true, data: { isNewUser: false } } as Awaited<
      ReturnType<typeof verifyOtpAction>
    >);
    const { container } = render(
      <div style={{ transform: "translateY(0)" }}>
        <AuthDialog open onClose={vi.fn()} initialStep={{ name: "otp", resendAfterSeconds: 30 }} initialMobile="9876543210" />
      </div>,
    );
    fireEvent.change(screen.getByLabelText("Digit 1 of 6"), { target: { value: "482193" } });

    const intro = await waitFor(() => {
      const node = document.body.querySelector<HTMLElement>(':scope > [aria-label="Welcome to Coke Food Loot"]');
      expect(node).not.toBeNull();
      return node;
    });
    expect(container).not.toContainElement(intro);
  });

  it("logs in and finishes as a re-login when opened from the logged-out screen", async () => {
    vi.mocked(verifyOtpAction).mockResolvedValue({ ok: true, data: { isNewUser: false } } as Awaited<
      ReturnType<typeof verifyOtpAction>
    >);
    render(
      <AuthDialog relogin open onClose={vi.fn()} initialStep={{ name: "otp", resendAfterSeconds: 30 }} initialMobile="9876543210" />,
    );
    fireEvent.change(screen.getByLabelText("Digit 1 of 6"), { target: { value: "482193" } });
    await waitFor(() => expect(finishIntroAction).toHaveBeenCalledWith(true));
    expect(verifyOtpAction).toHaveBeenCalledWith("9876543210", "482193", true);
  });

  it("starts on the first field, not the close button", () => {
    // Like a browser: showModal() focuses the first focusable element, which is the close button.
    const showModal = vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
      this.querySelector<HTMLElement>("button, input")?.focus();
    });
    render(<AuthDialog open onClose={vi.fn()} />);
    showModal.mockRestore();
    expect(screen.getByRole("button", { name: "Close" })).not.toHaveFocus();
    expect(document.activeElement).toBeInstanceOf(HTMLInputElement);
  });

  it("can open on a later step", () => {
    render(<AuthDialog open onClose={vi.fn()} initialStep={{ name: "register" }} initialMobile="9876543210" />);
    expect(screen.getByRole("heading", { name: "Tell us a bit about yourself" })).toBeInTheDocument();
  });
});
