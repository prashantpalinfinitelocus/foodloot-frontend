import type { AdminPartner, AdminReward, AdminStock } from "@/types/admin";

import { formatNumber } from "./format";
import type { UploadRow } from "./vouchers-overview";

export type RemovalScope = "code" | "batch" | "reward" | "partner";

export interface RemovalOption {
  scope: RemovalScope;
  title: string;
  detail: string;
  disabled?: boolean;
}

export interface RemovalPlan {
  scope: RemovalScope;
  /** What the removal API gets as `ref`: a code, batch id, reward id or partner id ("" while a code is still empty). */
  ref: string;
  /** How many unclaimed vouchers leave stock, or undefined for a single code (one, if it is available). */
  count?: number;
  options: RemovalOption[];
  buttonLabel: string;
  note: string;
  partnerName: string;
}

/** The "Remove unclaimed vouchers?" dialog of one upload (Figma 05b): four widening scopes, each with its count. */
export function buildRemovalPlan(input: {
  upload: UploadRow;
  scope: RemovalScope;
  code: string;
  stock: AdminStock[];
  rewards: AdminReward[];
  partners: AdminPartner[];
}): RemovalPlan {
  const { upload, scope, code, stock, rewards, partners } = input;
  const reward = rewards.find((r) => r.id === upload.rewardId);
  const partner = partners.find((p) => p.id === upload.partnerId);
  const partnerName = partner?.name ?? upload.partnerName;
  const rewardCount = stock.filter((s) => s.rewardId === upload.rewardId).reduce((sum, s) => sum + s.available, 0);
  const partnerCount = stock.filter((s) => s.partnerId === upload.partnerId).reduce((sum, s) => sum + s.available, 0);

  const options: RemovalOption[] = [
    { scope: "code", title: "One voucher code", detail: "Paste the code to remove" },
    { scope: "batch", title: "This upload", detail: `${upload.fileName} · ${formatNumber(upload.available)} unclaimed` },
    {
      scope: "reward",
      title: "The whole reward",
      detail: reward ? `${reward.offerText} · ${formatNumber(rewardCount)} unclaimed` : "This file covers several rewards",
      disabled: !reward,
    },
    { scope: "partner", title: `Everything from ${partnerName || "the partner"}`, detail: "If a partner leaves the campaign", disabled: !upload.partnerId },
  ];

  const target = { code: code.trim(), batch: upload.id, reward: upload.rewardId, partner: upload.partnerId }[scope];
  const count = scope === "batch" ? upload.available : scope === "reward" ? rewardCount : scope === "partner" ? partnerCount : undefined;
  return {
    scope,
    ref: target,
    count,
    options,
    buttonLabel: count === undefined ? "Remove voucher" : `Remove ${formatNumber(count)} voucher${count === 1 ? "" : "s"}`,
    note:
      count === undefined
        ? "Only an unclaimed voucher can be removed. You can undo this for 7 days."
        : `${formatNumber(count)} vouchers leave stock right away. You can undo this for 7 days from the upload's menu.`,
    partnerName,
  };
}
