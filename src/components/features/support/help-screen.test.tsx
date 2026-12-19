import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";

import { HelpScreen } from "./help-screen";

import { visit } from "../../../../tests/next-router";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({
    campaign: {
      support: { phone: "1800 208 2653", phoneDial: "18002082653", email: "indiahelpline@coca-cola.com" },
    },
  }),
}));

function CurrentView() {
  return <span data-testid="view">{useAppView().view}</span>;
}

function renderHelp() {
  visit("/help");
  return render(
    <AppViewProvider>
      <HelpScreen />
      <CurrentView />
    </AppViewProvider>,
  );
}

describe("HelpScreen", () => {
  it("lists the call, email and FAQ channels", () => {
    renderHelp();
    expect(screen.getByRole("heading", { level: 1, name: "Need help?" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1800 208 2653 (toll-free)" })).toHaveAttribute(
      "href",
      "tel:18002082653",
    );
    expect(screen.getByRole("link", { name: "indiahelpline@coca-cola.com" })).toHaveAttribute(
      "href",
      "mailto:indiahelpline@coca-cola.com",
    );
    expect(screen.getByText("Mon–Sat : 9am–9pm")).toBeInTheDocument();
    expect(screen.getByText("We reply within a day")).toBeInTheDocument();
  });

  it("copies the number and the email with a confirmation toast", async () => {
    const user = userEvent.setup();
    renderHelp();
    await user.click(screen.getByRole("button", { name: "Copy phone number" }));
    expect(await navigator.clipboard.readText()).toBe("1800 208 2653");
    expect(screen.getByRole("status")).toHaveTextContent("Number copied");

    await user.click(screen.getByRole("button", { name: "Copy email address" }));
    expect(await navigator.clipboard.readText()).toBe("indiahelpline@coca-cola.com");
    expect(screen.getByRole("status")).toHaveTextContent("Email copied");
    expect(events.all()).toEqual([
      ["support_click", { support_action: "copy_number" }],
      ["support_click", { support_action: "copy_email" }],
    ]);
  });

  it("says how else to copy when the clipboard is blocked (B5-02)", async () => {
    const user = userEvent.setup();
    renderHelp();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("denied"));
    await user.click(screen.getByRole("button", { name: "Copy email address" }));
    expect(screen.getByRole("status")).toHaveTextContent("Couldn't copy – long-press to copy");
    writeText.mockRestore();
  });

  it("ticks when the number is copied", async () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    const user = userEvent.setup();
    renderHelp();
    await user.click(screen.getByRole("button", { name: "Copy phone number" }));
    expect(vibrate).toHaveBeenCalledWith(10);
    Reflect.deleteProperty(navigator, "vibrate");
  });

  it("opens the FAQs", async () => {
    renderHelp();
    await userEvent.click(screen.getByRole("button", { name: "Open FAQs" }));
    expect(screen.getByTestId("view")).toHaveTextContent("faqs");
  });

  it("draws the copy icons and the FAQ arrow as vectors/text, so they stay sharp", () => {
    renderHelp();
    for (const name of ["Copy phone number", "Copy email address"]) {
      const button = screen.getByRole("button", { name });
      expect(button.querySelector("svg path")).toHaveAttribute("stroke", "#111111");
      expect(button.querySelector("img")).toBeNull();
    }
    expect(screen.getByRole("button", { name: "Open FAQs" })).toHaveTextContent("→");
    expect(screen.getByRole("button", { name: "Open FAQs" }).querySelector("img")).toBeNull();
  });
});
