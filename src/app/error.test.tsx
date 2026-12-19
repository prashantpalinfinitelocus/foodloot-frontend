import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ROUTES } from "@/constants/routes";

import ErrorPage from "./error";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("route error boundary", () => {
  it("retries the failed segment and offers a way home", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();

    render(<ErrorPage error={new Error("boom")} retry={retry} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", ROUTES.landing);
  });

  it("shows the server error digest as a support reference", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = Object.assign(new Error("hidden"), { digest: "abc123" });

    render(<ErrorPage error={error} retry={() => {}} />);

    expect(screen.getByText("Reference: abc123")).toBeInTheDocument();
  });

  it("logs the error once", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("boom");

    render(<ErrorPage error={error} retry={() => {}} />);

    expect(log).toHaveBeenCalledWith(error);
  });
});
