import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";
import type { AppView } from "@/constants/views";

import { logoutAction } from "@/actions/auth.actions";

import { MenuDrawer } from "./menu-drawer";

import { hrefForView } from "@/constants/routes";

import { testRouter, visit } from "../../../../tests/next-router";

vi.mock("@/actions/auth.actions", () => ({ logoutAction: vi.fn() }));
vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({ balance: 7620, user: { mobile: "9876543210" } }),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

function CurrentView() {
  return <span data-testid="view">{useAppView().view}</span>;
}

function renderMenu(view: AppView = "home") {
  visit(hrefForView(view));
  return render(
    <AppViewProvider openingView={view === "campaignEnded" ? view : undefined}>
      <MenuDrawer />
      <CurrentView />
    </AppViewProvider>,
  );
}

describe("MenuDrawer", () => {
  it("opens with the masked number, balance, menu items and log out", async () => {
    renderMenu();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));

    expect(screen.getByText("Signed in as")).toBeInTheDocument();
    expect(screen.getByText("+91 98••• ••210")).toBeInTheDocument();
    expect(screen.getByText("7,620")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Home" })).toHaveAttribute("aria-current", "page");
    for (const label of ["Rewards", "My wallet", "My profile", "How to participate", "Need help?"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Legal" })).toBeInTheDocument();
  });

  it("logs out straight away, with no loader", async () => {
    renderMenu();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.click(screen.getByRole("button", { name: "Log out" }));

    await waitFor(() => expect(logoutAction).toHaveBeenCalledOnce());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(/Logging out/)).not.toBeInTheDocument();
  });

  it("navigates and closes when an item is chosen", async () => {
    renderMenu();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.click(screen.getByRole("button", { name: "My profile" }));

    expect(screen.getByTestId("view")).toHaveTextContent("profile");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("stays open while the chosen page loads, so the page underneath never flashes", async () => {
    renderMenu();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(testRouter.prefetch).toHaveBeenCalledWith("/wallet");
    testRouter.push.mockImplementationOnce(() => {}); // the next page is still on its way
    await userEvent.click(screen.getByRole("button", { name: "My profile" }));

    expect(testRouter.push).toHaveBeenCalledWith("/profile");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "true");
  });

  it("just closes when the item is the page already showing", async () => {
    renderMenu("help");
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.click(screen.getByRole("button", { name: "Need help?" }));
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("closes and goes Home from the logo", async () => {
    renderMenu();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.click(screen.getByRole("button", { name: "Open my wallet" }));
    expect(screen.getByTestId("view")).toHaveTextContent("wallet");

    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.click(screen.getByRole("button", { name: "Coca-Cola, go to Home" }));
    expect(screen.getByTestId("view")).toHaveTextContent("home");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("opens over 300ms, and on desktop over 200ms away from Home, Rewards and My wins (Figma)", () => {
    const { unmount } = renderMenu("home");
    let dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).toHaveClass("open:animate-dissolve-menu");
    expect(dialog).not.toHaveClass("md:open:animate-dissolve-tab");
    unmount();

    renderMenu("help");
    dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).toHaveClass("open:animate-dissolve-menu", "md:open:animate-dissolve-tab");
  });
});
