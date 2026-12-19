import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { AdminMobileNav } from "./admin-mobile-nav";

let pathname = "/admin";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

beforeAll(() => {
  // Like a browser: showModal() opens the dialog, close() shuts it.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  pathname = "/admin";
});

const menu = () => screen.getByRole("dialog", { hidden: true });

describe("AdminMobileNav", () => {
  it("opens the menu from its button and closes it from the close button", async () => {
    render(
      <AdminMobileNav>
        <button type="button">Rewards</button>
      </AdminMobileNav>,
    );
    expect(menu()).not.toHaveAttribute("open");

    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(menu()).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Rewards" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(menu()).not.toHaveAttribute("open");
  });

  it("closes when the admin goes to another page", async () => {
    const { rerender } = render(<AdminMobileNav>links</AdminMobileNav>);
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(menu()).toHaveAttribute("open");

    pathname = "/admin/vouchers";
    rerender(<AdminMobileNav>links</AdminMobileNav>);

    expect(menu()).not.toHaveAttribute("open");
  });

  it("closes when the dimmed area outside the panel is clicked", async () => {
    render(<AdminMobileNav>links</AdminMobileNav>);
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));

    await userEvent.click(menu());

    expect(menu()).not.toHaveAttribute("open");
  });
});
