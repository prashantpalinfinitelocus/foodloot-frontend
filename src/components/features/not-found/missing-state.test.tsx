import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";

import { testRouter, visit } from "../../../../tests/next-router";

import { MissingState } from "./missing-state";

function Chrome() {
  const { view, chrome } = useAppView();
  return <p data-testid="chrome">{`${view}|${chrome}`}</p>;
}

const renderMissing = (shown: boolean) => (
  <AppViewProvider>
    {shown && <MissingState title="Reward not found" description="Gone." action={<button type="button">Browse rewards</button>} />}
    <Chrome />
  </AppViewProvider>
);

describe("MissingState", () => {
  it("puts the not-found header and nav around a page whose subject is missing, and gives them back after", () => {
    visit("/rewards/reward?id=nope");
    const { rerender } = render(renderMissing(true));
    expect(screen.getByRole("heading", { name: "Reward not found" })).toBeInTheDocument();
    expect(screen.getByTestId("chrome")).toHaveTextContent("rewardDetail|notFound");

    rerender(renderMissing(false));
    expect(screen.getByTestId("chrome")).toHaveTextContent("rewardDetail|rewardDetail");
  });

  it("offers its own way on, and a way back", async () => {
    visit("/rewards/reward?id=nope");
    render(renderMissing(true));
    expect(screen.getByRole("button", { name: "Browse rewards" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(testRouter.push).toHaveBeenCalledWith("/");
  });
});
