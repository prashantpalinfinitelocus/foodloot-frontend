import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { testRouter, visit } from "../../../tests/next-router";

import { AppViewProvider, useAppView, ViewButton } from "./app-view";

function Probe() {
  const { view, id, open, replace, back } = useAppView();
  return (
    <>
      <p data-testid="now">{`${view}|${id ?? ""}`}</p>
      <button onClick={() => open("rewardDetail", "r1")}>detail</button>
      <button onClick={() => open("home")}>home</button>
      <button onClick={() => replace("rewards", "kfc")}>filter</button>
      <button onClick={() => back()}>back</button>
      <button onClick={() => back("help")}>back to help</button>
    </>
  );
}

const renderAt = (url: string, openingView?: "campaignEnded") => {
  visit(url);
  return render(
    <AppViewProvider openingView={openingView}>
      <Probe />
    </AppViewProvider>,
  );
};

describe("app view", () => {
  it("shows the screen of the page, with its subject from ?id=", () => {
    renderAt("/rewards/reward?id=r9");
    expect(screen.getByTestId("now")).toHaveTextContent("rewardDetail|r9");
  });

  it("shows the not-found screen for an address that isn't a page", () => {
    renderAt("/walet");
    expect(screen.getByTestId("now")).toHaveTextContent("notFound|");
  });

  it("shows Home at /", () => {
    renderAt("/");
    expect(screen.getByTestId("now")).toHaveTextContent("home|");
  });

  it("opens on the campaign's end once it is over, then lets the user reach Home", async () => {
    renderAt("/", "campaignEnded");
    expect(screen.getByTestId("now")).toHaveTextContent("campaignEnded|");
    act(() => screen.getByText("detail").click());
    expect(screen.getByTestId("now")).toHaveTextContent("rewardDetail|r1");
    act(() => screen.getByText("back").click());
    await waitFor(() => expect(screen.getByTestId("now")).toHaveTextContent("home|"));
  });

  it("keeps the campaign's end up until the next page is in, so Home never flashes in between", () => {
    renderAt("/", "campaignEnded");
    testRouter.push.mockImplementationOnce(() => {}); // the next page is still on its way
    act(() => screen.getByText("detail").click());
    expect(testRouter.push).toHaveBeenCalledWith("/rewards/reward?id=r1");
    expect(screen.getByTestId("now")).toHaveTextContent("campaignEnded|");
  });

  it("shows Home at once when the campaign's end leads to Home itself", () => {
    renderAt("/", "campaignEnded");
    act(() => screen.getByText("home").click());
    expect(screen.getByTestId("now")).toHaveTextContent("home|");
  });

  it("shows a page opened from its own address even once the campaign is over", () => {
    renderAt("/wallet", "campaignEnded");
    expect(screen.getByTestId("now")).toHaveTextContent("wallet|");
  });

  it("opens a screen by pushing its page", () => {
    renderAt("/rewards");
    act(() => screen.getByText("detail").click());
    expect(testRouter.push).toHaveBeenCalledWith("/rewards/reward?id=r1");
  });

  it("replaces the page for a same-flow change, so Back skips it", () => {
    renderAt("/rewards");
    act(() => screen.getByText("filter").click());
    expect(testRouter.replace).toHaveBeenCalledWith("/rewards?id=kfc");
  });

  it("goes back a page after opening one", () => {
    renderAt("/rewards");
    act(() => screen.getByText("detail").click());
    act(() => screen.getByText("back").click());
    expect(testRouter.back).toHaveBeenCalledTimes(1);
  });

  it("goes to the fallback when the visit started on this page, rather than leaving the site", () => {
    renderAt("/faqs");
    act(() => screen.getByText("back to help").click());
    expect(testRouter.back).not.toHaveBeenCalled();
    expect(testRouter.push).toHaveBeenCalledWith("/help");
  });

  it("opens a page from a ViewButton", () => {
    visit("/");
    render(
      <AppViewProvider>
        <ViewButton view="wallet">wallet</ViewButton>
      </AppViewProvider>,
    );
    act(() => screen.getByText("wallet").click());
    expect(testRouter.push).toHaveBeenCalledWith("/wallet");
  });
});
