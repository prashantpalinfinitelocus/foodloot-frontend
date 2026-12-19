import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";
import { hrefForView } from "@/constants/routes";
import type { AppView } from "@/constants/views";

import { BuyNow } from "./buy-now";

import { visit } from "../../../../tests/next-router";

const pill = () => screen.getByRole("button", { name: "Buy now" });

function GoToRewards() {
  const { open } = useAppView();
  return (
    <button type="button" onClick={() => open("rewards")}>
      Go to rewards
    </button>
  );
}

function renderAt(view: AppView) {
  visit(hrefForView(view));
  return render(
    <AppViewProvider>
      <BuyNow />
      <GoToRewards />
    </AppViewProvider>,
  );
}

describe("BuyNow", () => {
  it.each<AppView>(["home", "rewards", "wallet", "enterCode", "profile", "rewardDetail"])("floats on %s", (view) => {
    renderAt(view);
    expect(pill()).toBeInTheDocument();
  });

  it("closes its menu when the page changes", async () => {
    renderAt("home");
    await userEvent.click(pill());
    expect(screen.getByRole("button", { name: "Close buy now" })).toHaveAttribute("aria-expanded", "true");
    // The dimmed page is in the way of a tap; the browser's Back or a link elsewhere still changes the page.
    screen.getByRole("button", { name: "Go to rewards" }).click();
    expect(await screen.findByRole("button", { name: "Buy now" })).toHaveAttribute("aria-expanded", "false");
  });
});
