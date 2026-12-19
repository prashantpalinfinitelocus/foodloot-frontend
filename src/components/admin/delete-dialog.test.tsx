import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { DeleteDialog, friendlyRefusal } from "./delete-dialog";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

const force = { label: "Delete anyway", description: "Also removes unclaimed vouchers." };
const conflict = { ok: false as const, error: { code: "CONFLICT", message: "Users have already claimed this reward." } };

describe("DeleteDialog", () => {
  it("deletes after the confirmation and reports it", async () => {
    const onDelete = vi.fn(async () => ({ ok: true as const, data: null }));
    const onDeleted = vi.fn();
    render(<DeleteDialog open onClose={vi.fn()} title="Delete this reward?" description="d" onDelete={onDelete} onDeleted={onDeleted} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(onDelete).toHaveBeenCalledWith(false);
  });

  it("shows the backend's 409 message and offers a forced delete", async () => {
    const onDelete = vi.fn(async (forced: boolean) => (forced ? { ok: true as const, data: null } : conflict));
    const onDeleted = vi.fn();
    render(<DeleteDialog open onClose={vi.fn()} title="Delete this reward?" description="d" force={force} onDelete={onDelete} onDeleted={onDeleted} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Users have already claimed this reward.");
    expect(onDeleted).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Delete anyway" }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(onDelete).toHaveBeenLastCalledWith(true);
  });

  it("shows the message without a force option when none is offered (voucher batches)", async () => {
    const onDelete = vi.fn(async () => ({ ok: false as const, error: { code: "CONFLICT", message: "This upload is published." } }));
    render(<DeleteDialog open onClose={vi.fn()} title="Delete this upload?" description="d" onDelete={onDelete} onDeleted={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("This upload is published.");
    expect(screen.queryByRole("button", { name: "Delete anyway" })).not.toBeInTheDocument();
  });
});

describe("friendlyRefusal", () => {
  it("drops the API's ?force=true hint but keeps the reason", () => {
    expect(friendlyRefusal("This reward has 3 claims. Add ?force=true to delete it with its vouchers.")).toBe("This reward has 3 claims.");
    expect(friendlyRefusal("Use ?force=true to override")).toBe("This can't be deleted while it is in use.");
    expect(friendlyRefusal("Published uploads can't be deleted.")).toBe("Published uploads can't be deleted.");
  });
});
