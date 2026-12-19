"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteRewardAction } from "@/actions/admin/rewards.actions";

import { AdminButton } from "./button";
import { DeleteDialog } from "./delete-dialog";
import { TrashIcon } from "./icons";
import { useAdminToast } from "./toast";

/** Delete a reward after a confirmation. If the backend refuses (409) the dialog says why and offers a forced delete. */
export function DeleteRewardButton({ rewardId, name, redirectTo, compact, link }: { rewardId: string; name: string; redirectTo?: string; compact?: boolean; link?: boolean }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [open, setOpen] = useState(false);

  return (
    <>
      {link ? (
        <button type="button" onClick={() => setOpen(true)} className="cursor-pointer font-medium text-(--a-muted) hover:text-(--a-red)">
          Delete reward
        </button>
      ) : compact ? (
        <button type="button" aria-label={`Delete ${name}`} onClick={() => setOpen(true)} className="cursor-pointer rounded-lg p-1.5 text-(--a-muted) hover:bg-(--a-fill) hover:text-(--a-red)">
          <TrashIcon />
        </button>
      ) : (
        <AdminButton variant="outline" icon={<TrashIcon />} onClick={() => setOpen(true)}>
          Delete reward
        </AdminButton>
      )}
      <DeleteDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Delete this reward?"
        description={`“${name}” disappears from the website and from this panel. This can't be undone.`}
        force={{ label: "Delete anyway", description: "Deleting anyway also removes the reward's unclaimed vouchers. Vouchers users already claimed stay in My wins." }}
        onDelete={(force) => deleteRewardAction(rewardId, force)}
        onDeleted={() => {
          toast.success("Reward deleted");
          if (redirectTo) router.push(redirectTo);
          else router.refresh();
        }}
      />
    </>
  );
}
