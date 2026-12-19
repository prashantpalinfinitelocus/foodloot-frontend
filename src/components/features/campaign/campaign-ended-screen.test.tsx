import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";

import { CampaignEndedScreen } from "./campaign-ended-screen";

vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({ campaign: { validTill: "2027-12-31" } }),
}));

function CurrentView() {
  return <span data-testid="view">{useAppView().view}</span>;
}

describe("CampaignEndedScreen", () => {
  it("announces the end date and sends the user to their wins", async () => {
    render(
      <AppViewProvider openingView="campaignEnded">
        <CampaignEndedScreen />
        <CurrentView />
      </AppViewProvider>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/That.s a wrap\s*on Food Loot/);
    expect(screen.getByText(/closed on 31 Dec .27/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Open my wins" }));
    expect(screen.getByTestId("view")).toHaveTextContent("myWins");
  });
});
