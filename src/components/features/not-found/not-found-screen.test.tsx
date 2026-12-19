import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { AppViewProvider } from "@/components/common/app-view";

import { testRouter, visit } from "../../../../tests/next-router";

import { NotFoundScreen } from "./not-found-screen";

const renderAt = (href: string) => {
  visit(href);
  render(
    <AppViewProvider>
      <NotFoundScreen />
    </AppViewProvider>,
  );
};

describe("NotFoundScreen", () => {
  it("says the page doesn't exist and goes Home", async () => {
    renderAt("/walet");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Go to Home" }));
    expect(testRouter.push).toHaveBeenCalledWith("/");
  });

  it("goes back to Home when the visit started on the broken link", async () => {
    renderAt("/walet");
    await userEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(testRouter.back).not.toHaveBeenCalled();
    expect(testRouter.push).toHaveBeenCalledWith("/");
  });
});
