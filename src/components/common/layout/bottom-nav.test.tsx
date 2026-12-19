import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";
import type { AppView } from "@/constants/views";

import { BottomNav } from "./bottom-nav";

import { hrefForView } from "@/constants/routes";

import { visit } from "../../../../tests/next-router";

function CurrentView() {
  const { view } = useAppView();
  return <span data-testid="view">{view}</span>;
}

function renderAt(view: AppView) {
  visit(hrefForView(view));
  return render(
    <AppViewProvider openingView={view === "campaignEnded" ? view : undefined}>
      <BottomNav />
      <CurrentView />
    </AppViewProvider>,
  );
}

// The phone tab bar and the desktop floating pill are both in the DOM; CSS shows one per breakpoint.
const mainNavs = () => screen.queryAllByRole("navigation", { name: "Main" });

describe("BottomNav", () => {
  it("marks the current tab and offers all three destinations, on phones and desktop", () => {
    renderAt("rewards");
    expect(mainNavs()).toHaveLength(2);
    for (const nav of mainNavs()) {
      expect(within(nav).getByRole("button", { name: "Rewards" })).toHaveAttribute("aria-current", "page");
      expect(within(nav).getByRole("button", { name: "Home" })).not.toHaveAttribute("aria-current");
      expect(within(nav).getByRole("button", { name: "Enter unique code" })).toBeInTheDocument();
    }
  });

  it("switches view when a tab is pressed", async () => {
    renderAt("home");
    const [phoneNav] = mainNavs();
    if (!phoneNav) throw new Error("no nav");
    await userEvent.click(within(phoneNav).getByRole("button", { name: "Enter unique code" }));
    expect(screen.getByTestId("view")).toHaveTextContent("enterCode");
  });

  it("keeps the desktop floating nav on screens whose phone layout has no tab bar", () => {
    renderAt("profile");
    expect(mainNavs()).toHaveLength(1);
    expect(mainNavs()[0]?.className).toContain("rounded-[40px]");
    expect(screen.getByRole("navigation", { name: "Legal" })).toBeInTheDocument();
  });

  it("has no nav at all once the campaign has ended", () => {
    renderAt("campaignEnded");
    expect(mainNavs()).toHaveLength(0);
  });

});
