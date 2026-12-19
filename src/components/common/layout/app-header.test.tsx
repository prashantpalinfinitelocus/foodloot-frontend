import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";
import type { AppView } from "@/constants/views";

import { AppHeader } from "./app-header";

import { hrefForView } from "@/constants/routes";

import { visit } from "../../../../tests/next-router";

vi.mock("@/actions/auth.actions", () => ({ logoutAction: vi.fn() }));
vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({ balance: 7620, user: { mobile: "9876543210" } }),
}));

function CurrentView() {
  return <span data-testid="view">{useAppView().view}</span>;
}

function renderAt(view: AppView) {
  visit(hrefForView(view));
  return render(
    <AppViewProvider openingView={view === "campaignEnded" ? view : undefined}>
      <AppHeader />
      <CurrentView />
    </AppViewProvider>,
  );
}

describe("AppHeader", () => {
  it("shows the menu button and the wallet balance on a menu view", () => {
    renderAt("home");
    expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open my wallet/i })).toHaveTextContent("7,620");
  });

  it("opens the wallet when the balance chip is pressed", async () => {
    renderAt("home");
    await userEvent.click(screen.getByRole("button", { name: /open my wallet/i }));
    expect(screen.getByTestId("view")).toHaveTextContent("wallet");
  });

  it("renders the page title and subtitle for titled views", () => {
    renderAt("faqs");
    expect(screen.getByRole("heading", { level: 1, name: "FAQs" })).toBeInTheDocument();
    expect(screen.getByText("Quick answers to what people ask most.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go back" })).toBeInTheDocument();
  });

  it("hides the wallet on phones for views that opt out, but keeps it in the desktop bar", () => {
    renderAt("profile");
    const wallet = screen.getByRole("button", { name: /open my wallet/i });
    expect(wallet.parentElement).toHaveClass("max-md:hidden");
    expect(wallet.parentElement).not.toHaveClass("md:hidden");
  });

  it("gives every screen the desktop menu, even ones that go back on phones", () => {
    renderAt("rewardDetail");
    expect(screen.getByRole("button", { name: "Go back" })).toHaveClass("md:hidden");
    expect(screen.getByRole("button", { name: "Open menu" }).parentElement).toHaveClass("max-md:hidden");
  });

  it("drops the wallet chip on the wallet itself", () => {
    renderAt("wallet");
    expect(screen.queryByRole("button", { name: /open my wallet/i })).not.toBeInTheDocument();
  });

  it("shows only the logo on desktop once the campaign has ended, and nothing on phones", () => {
    const { container } = renderAt("campaignEnded");
    expect(container.querySelector("header")).toHaveClass("max-md:hidden");
    expect(screen.queryByRole("button", { name: "Open menu" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /open my wallet/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Home" })).toBeInTheDocument();
  });
});
