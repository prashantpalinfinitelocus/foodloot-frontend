import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { Sheet } from "./sheet";

beforeAll(() => {
  // Like a browser: showModal() opens the dialog and focuses its first button.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
    this.querySelector<HTMLElement>("button")?.focus();
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

const renderSheet = (props: Partial<Parameters<typeof Sheet>[0]> = {}) =>
  render(
    <Sheet open onClose={vi.fn()} labelledBy="title" showClose {...props}>
      <h2 id="title">Want a nudge?</h2>
      <button type="button">Turn on alerts</button>
    </Sheet>,
  );

describe("Sheet", () => {
  it("opens with nothing picked: the sheet has focus, not its first button", () => {
    renderSheet();
    const sheet = screen.getByRole("dialog", { name: "Want a nudge?" });
    expect(sheet).toHaveFocus();
    expect(screen.getByRole("button", { name: "Turn on alerts" })).not.toHaveFocus();
    expect(screen.getByRole("button", { name: "Close" })).not.toHaveFocus();
  });

  it("keeps the legal links under the sheet", () => {
    renderSheet();
    expect(screen.getByRole("link", { name: /Privacy Policy/ })).toBeInTheDocument();
  });

  it("closes from its close button", async () => {
    const onClose = vi.fn();
    renderSheet({ onClose });
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("takes a screen's own styles for its handle and close button", () => {
    renderSheet({ handleClassName: "bg-[#a3a3a3]", closeClassName: "size-9" });
    const sheet = screen.getByRole("dialog", { name: "Want a nudge?" });
    expect(sheet.querySelector('[aria-hidden="true"]')).toHaveClass("bg-[#a3a3a3]");
    expect(screen.getByRole("button", { name: "Close" })).toHaveClass("size-9");
  });
});
