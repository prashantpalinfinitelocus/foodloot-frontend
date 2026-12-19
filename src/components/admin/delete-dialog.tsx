"use client";

import { useState, useTransition } from "react";

import type { AdminActionResult } from "@/actions/admin/result";

import { AdminButton } from "./button";
import { Modal } from "./modal";

export interface DeleteDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  /** Runs the delete. `force` is true only after the admin chose the override offered below. */
  onDelete: (force: boolean) => Promise<AdminActionResult<null>>;
  onDeleted: () => void;
  /** When the backend refuses with 409, offer this override (e.g. rewards support `?force=true`). */
  force?: { label: string; description: string };
}

/** Confirmation for a delete. A 409 from the backend keeps the dialog open and shows its message. */
/** Drops the API's own hint about `?force=true`: the dialog offers that as a button instead. */
export function friendlyRefusal(message: string): string {
  const kept = message
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/force/i.test(sentence))
    .join(" ")
    .trim();
  return kept || "This can't be deleted while it is in use.";
}

export function DeleteDialog({ open, onClose, title, description, onDelete, onDeleted, force }: DeleteDialogProps) {
  const [pending, start] = useTransition();
  const [refusal, setRefusal] = useState<string>();
  const [canForce, setCanForce] = useState(false);

  const close = () => {
    setRefusal(undefined);
    setCanForce(false);
    onClose();
  };

  const run = (forced: boolean) =>
    start(async () => {
      setRefusal(undefined);
      const result = await onDelete(forced);
      if (result.ok) {
        close();
        onDeleted();
        return;
      }
      setRefusal(friendlyRefusal(result.error.message));
      setCanForce(result.error.code === "CONFLICT" && Boolean(force) && !forced);
    });

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      description={description}
      footer={
        <>
          <AdminButton variant="ghost" onClick={close}>
            Keep it
          </AdminButton>
          {canForce && force ? (
            <AdminButton variant="outline" onClick={() => run(true)} loading={pending}>
              {force.label}
            </AdminButton>
          ) : null}
          {!canForce ? (
            <AdminButton variant="danger" onClick={() => run(false)} loading={pending}>
              Delete
            </AdminButton>
          ) : null}
        </>
      }
    >
      {refusal ? (
        <div role="alert" className="flex flex-col gap-1 rounded-2xl bg-(--a-red-soft) px-4 py-3 text-base text-(--a-red)">
          <p className="font-medium">{refusal}</p>
          {canForce && force ? <p className="text-xs">{force.description}</p> : null}
        </div>
      ) : null}
    </Modal>
  );
}
