import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { BUY_NOW_STORES } from "@/constants/buy-now";

import { BuyNowFloater } from "./buy-now-floater";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

const pill = () => screen.getByRole("button", { name: "Buy now" });
const menu = () => screen.getByRole("list", { name: "Buy Coca-Cola online", hidden: true });

describe("BuyNowFloater", () => {
  it("starts closed: the pill offers the menu and the stores are out of reach", () => {
    render(<BuyNowFloater />);
    expect(pill()).toHaveAttribute("aria-expanded", "false");
    expect(menu()).toHaveAttribute("inert");
  });

  it("opens a menu of every store, each opening in a new tab, and moves focus to the close button", async () => {
    render(<BuyNowFloater />);
    await userEvent.click(pill());

    const close = screen.getByRole("button", { name: "Close buy now" });
    expect(close).toHaveAttribute("aria-expanded", "true");
    expect(close).toHaveFocus();
    expect(menu()).not.toHaveAttribute("inert");

    const links = within(menu()).getAllByRole("link");
    expect(links).toHaveLength(BUY_NOW_STORES.length);
    for (const store of BUY_NOW_STORES) {
      const link = within(menu()).getByRole("link", { name: `Buy on ${store.name}` });
      expect(link).toHaveAttribute("href", store.href);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  it("closes from the close button and gives focus back to the pill", async () => {
    render(<BuyNowFloater />);
    await userEvent.click(pill());
    await userEvent.click(screen.getByRole("button", { name: "Close buy now" }));
    expect(pill()).toHaveAttribute("aria-expanded", "false");
    expect(pill()).toHaveFocus();
    expect(menu()).toHaveAttribute("inert");
  });

  it("reports the pill, the store and the close button, each tap once", async () => {
    render(<BuyNowFloater isLoggedIn />);
    await userEvent.click(pill());
    await userEvent.click(screen.getByRole("button", { name: "Close buy now" }));
    expect(events.all()).toEqual([
      ["buy_now_click", { is_logged_in: true }],
      ["buy_now_closed", {}],
    ]);

    await userEvent.click(pill());
    const link = within(menu()).getByRole("link", { name: "Buy on Swiggy Instamart" });
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    expect(events.all().slice(3)).toEqual([
      ["buy_now_store_click", { store: "swiggy_instamart", outbound_url: link.getAttribute("href") }],
    ]);
  });

  it("closes on Escape", async () => {
    render(<BuyNowFloater />);
    await userEvent.click(pill());
    await userEvent.keyboard("{Escape}");
    expect(pill()).toHaveAttribute("aria-expanded", "false");
    expect(pill()).toHaveFocus();
  });

  it("closes when the dimmed page is tapped", async () => {
    render(<BuyNowFloater />);
    await userEvent.click(pill());
    await userEvent.click(screen.getByTestId("buy-now-scrim"));
    expect(pill()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes once a store is chosen", async () => {
    render(<BuyNowFloater />);
    await userEvent.click(pill());
    const [first] = within(menu()).getAllByRole("link");
    if (!first) throw new Error("no store");
    first.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(first);
    expect(pill()).toHaveAttribute("aria-expanded", "false");
  });

  it("is dragged up and down without opening, and opens on a plain tap afterwards", () => {
    render(<BuyNowFloater />);
    const button = pill();
    const root = button.parentElement;
    if (!root) throw new Error("no floater");
    // Resting 600px down a page with no header: it can rise 588px, to 12px below the top.
    root.getBoundingClientRect = () => ({ top: 600, bottom: 644, height: 44 }) as DOMRect;

    fireEvent.pointerDown(button, { pointerId: 1, button: 0, clientY: 600 });
    fireEvent.pointerMove(button, { pointerId: 1, clientY: 500 });
    fireEvent.pointerUp(button, { pointerId: 1, clientY: 500 });
    fireEvent.click(button);
    expect(root).toHaveStyle({ transform: "translateY(-100px)" });
    expect(button).toHaveAttribute("aria-expanded", "false");

    // It never goes below where it rests, above the bottom nav.
    fireEvent.pointerDown(button, { pointerId: 2, button: 0, clientY: 500 });
    fireEvent.pointerMove(button, { pointerId: 2, clientY: 900 });
    fireEvent.pointerUp(button, { pointerId: 2, clientY: 900 });
    expect(root).toHaveStyle({ transform: "translateY(0px)" });

    // A press that barely moves is a tap.
    fireEvent.pointerDown(button, { pointerId: 3, button: 0, clientY: 600 });
    fireEvent.pointerMove(button, { pointerId: 3, clientY: 602 });
    fireEvent.pointerUp(button, { pointerId: 3, clientY: 602 });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("stops 12px under the header however far it is dragged up", () => {
    render(
      <>
        <header />
        <BuyNowFloater />
      </>,
    );
    const button = pill();
    const root = button.parentElement;
    const header = document.querySelector("header");
    if (!root || !header) throw new Error("no floater");
    header.getBoundingClientRect = () => ({ top: 0, bottom: 80, height: 80 }) as DOMRect;
    root.getBoundingClientRect = () => ({ top: 600, bottom: 644, height: 44 }) as DOMRect;

    fireEvent.pointerDown(button, { pointerId: 1, button: 0, clientY: 600 });
    fireEvent.pointerMove(button, { pointerId: 1, clientY: -200 });
    fireEvent.pointerUp(button, { pointerId: 1, clientY: -200 });
    expect(root).toHaveStyle({ transform: "translateY(-508px)" });
  });
});
