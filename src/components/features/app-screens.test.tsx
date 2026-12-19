import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AppViewProvider, useAppView, ViewButton } from "@/components/common/app-view";

import { visit } from "../../../tests/next-router";

import { AppScreens } from "./app-screens";

vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({
    partners: [{ id: "dominos" }],
    homePartners: [{ id: "kfc" }],
    loot: { options: [{ partnerId: "subway" }] },
  }),
}));
// Its own test covers what it reports.
vi.mock("@/components/common/analytics/app-analytics", () => ({ AppAnalytics: () => null }));
vi.mock("@/components/features/rewards/rewards-hub", () => ({
  RewardsHub: ({ partner }: { partner?: string }) => <p data-testid="screen">{`rewards:${partner ?? "all"}`}</p>,
}));
vi.mock("@/components/features/loot/loot-screen", () => ({
  LootScreen: ({ initialPartner }: { initialPartner?: string }) => <p data-testid="screen">{`loot:${initialPartner ?? "overview"}`}</p>,
}));
vi.mock("@/components/features/not-found/not-found-screen", () => ({
  NotFoundScreen: () => <p data-testid="screen">not found</p>,
}));

const renderAt = (href: string) => {
  visit(href);
  render(
    <AppViewProvider>
      <AppScreens />
    </AppViewProvider>,
  );
  return screen.getByTestId("screen");
};

function Links() {
  const { back } = useAppView();
  return (
    <>
      <ViewButton view="loot" transition="push">loot card</ViewButton>
      <ViewButton view="rewards" viewId="kfc" transition="dissolve">brand</ViewButton>
      <button onClick={() => back()}>back</button>
    </>
  );
}

const renderWithLinks = (href: string) => {
  visit(href);
  render(
    <AppViewProvider>
      <Links />
      <AppScreens />
    </AppViewProvider>,
  );
};

const entryOf = () => screen.getByTestId("screen").parentElement?.getAttribute("data-entry") ?? null;

describe("AppScreens", () => {
  it("slides in the screen opened with a push, as the prototype's Loot card does", async () => {
    renderWithLinks("/rewards");
    act(() => screen.getByText("loot card").click());
    await waitFor(() => expect(screen.getByTestId("screen")).toHaveTextContent("loot:overview"));
    expect(entryOf()).toBe("push");
  });

  it("fades in the screen opened with a dissolve, as the prototype's brand cards do", async () => {
    renderWithLinks("/loot");
    act(() => screen.getByText("brand").click());
    await waitFor(() => expect(screen.getByTestId("screen")).toHaveTextContent("rewards:kfc"));
    expect(entryOf()).toBe("dissolve");
  });

  it("shows a screen opened without a transition, or reached by Back, at once", async () => {
    renderWithLinks("/rewards");
    expect(entryOf()).toBeNull();
    act(() => screen.getByText("loot card").click());
    await waitFor(() => expect(screen.getByTestId("screen")).toHaveTextContent("loot:overview"));
    act(() => screen.getByText("back").click());
    await waitFor(() => expect(screen.getByTestId("screen")).toHaveTextContent("rewards:all"));
    expect(entryOf()).toBeNull();
  });

  it("filters Rewards by a partner from the address", () => {
    expect(renderAt("/rewards?id=kfc")).toHaveTextContent("rewards:kfc");
  });

  it("ignores a partner in the address that isn't one of the campaign's, on Rewards", () => {
    expect(renderAt("/rewards?id=nobody")).toHaveTextContent("rewards:all");
  });

  it("ignores a partner in the address that isn't one of the campaign's, on the Loot", () => {
    expect(renderAt("/loot?id=nobody")).toHaveTextContent("loot:overview");
  });

  it("opens a Loot partner from the address", () => {
    expect(renderAt("/loot?id=subway")).toHaveTextContent("loot:subway");
  });

  it("shows the not-found screen for an address that isn't a page", () => {
    expect(renderAt("/rewards/nope")).toHaveTextContent("not found");
  });
});
