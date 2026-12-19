import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { AppViewProvider, useAppView, ViewButton } from "@/components/common/app-view";

import { PageBackLink } from "./page-back-link";

import { visit } from "../../../../tests/next-router";

function Probe() {
  const { view } = useAppView();
  return (
    <>
      <p data-testid="view">{view}</p>
      <ViewButton view="rewardDetail" viewId="r1">
        Open reward
      </ViewButton>
      <PageBackLink label="Rewards" fallback="rewards" />
    </>
  );
}

describe("PageBackLink", () => {
  it("goes back to the previous screen, named for where it leads", async () => {
    visit("/rewards");
    render(
      <AppViewProvider>
        <Probe />
      </AppViewProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open reward" }));
    expect(screen.getByTestId("view")).toHaveTextContent("rewardDetail");

    await userEvent.click(screen.getByRole("button", { name: "Back to Rewards" }));
    expect(screen.getByTestId("view")).toHaveTextContent("rewards");
  });

  it("falls back to its screen when there is nothing to go back to", async () => {
    visit("/rewards/reward");
    render(
      <AppViewProvider>
        <Probe />
      </AppViewProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Back to Rewards" }));
    expect(screen.getByTestId("view")).toHaveTextContent("rewards");
  });
});
