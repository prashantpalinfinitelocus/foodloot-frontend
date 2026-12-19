"use client";

import { useState, useTransition } from "react";

import { deleteVoucherFeedAction, syncVoucherFeedAction } from "@/actions/admin/vouchers.actions";
import { formatDateTime, formatNumber } from "@/lib/admin/format";
import type { AdminPartner, AdminReward, VoucherFeed } from "@/types/admin";

import { AdminButton } from "./button";
import { Field, TextInput } from "./form";
import { useAdminToast } from "./toast";

/** The two fields of an API link (Figma 07b): the feed URL and its access key. Partner and reward come from the page above. */
export function FeedFields({ url, accessKey, onUrl, onKey, error }: { url: string; accessKey: string; onUrl: (v: string) => void; onKey: (v: string) => void; error?: string }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-(--a-line) bg-white p-4 sm:p-6">
      <Field label="Link to the voucher feed" htmlFor="feed-url">
        <TextInput id="feed-url" value={url} onChange={(e) => onUrl(e.target.value)} placeholder="https://" inputMode="url" />
      </Field>
      <Field label="Access key" htmlFor="feed-key" error={error} hint="We check the link every hour and add new codes to this reward. The key is stored sealed and never shown again.">
        <TextInput id="feed-key" type="password" autoComplete="off" value={accessKey} onChange={(e) => onKey(e.target.value)} invalid={Boolean(error)} />
      </Field>
    </div>
  );
}

export function FeedList({ feeds, partners, rewards }: { feeds: VoucherFeed[]; partners: AdminPartner[]; rewards: AdminReward[] }) {
  const toast = useAdminToast();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string>();
  const [removed, setRemoved] = useState<string[]>([]);
  const partnerName = (id: string) => partners.find((p) => p.id === id)?.name ?? "";
  const rewardName = (id?: string) => rewards.find((r) => r.id === id)?.offerText;
  const visible = feeds.filter((f) => !removed.includes(f.id));
  if (visible.length === 0) return null;

  const sync = (id: string) =>
    start(async () => {
      setBusy(id);
      const r = await syncVoucherFeedAction(id);
      setBusy(undefined);
      if (!r.ok) return toast.error(r.error.message);
      toast.success(`Checked. ${formatNumber(r.data.lastNewVouchers)} new vouchers.`);
    });

  const remove = (id: string) =>
    start(async () => {
      setBusy(id);
      const r = await deleteVoucherFeedAction(id);
      setBusy(undefined);
      if (!r.ok) return toast.error(r.error.message);
      setRemoved((list) => [...list, id]);
      toast.success("API link removed. Existing vouchers stay live.");
    });

  return (
    <section aria-label="Connected API links" className="flex flex-col gap-3 border-t border-(--a-line) pt-6">
      <h2 className="text-base font-medium">Connected API links</h2>
      <ul className="flex flex-col rounded-3xl border border-(--a-line)">
        {visible.map((feed) => (
          <li key={feed.id} className="flex items-center gap-4 p-4 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-(--a-line)">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="truncate text-base font-medium">{feed.name || partnerName(feed.partnerId)}</p>
              <p className="truncate text-xs text-(--a-muted)">
                {partnerName(feed.partnerId)}
                {rewardName(feed.rewardId) ? ` · ${rewardName(feed.rewardId)}` : ""} · {feed.url}
              </p>
              <p className={feed.lastError ? "text-xs text-(--a-red)" : "text-xs text-(--a-muted)"}>
                {feed.lastError
                  ? `Last check failed: ${feed.lastError}`
                  : feed.lastSyncedAt
                    ? `Last sync ${formatDateTime(feed.lastSyncedAt)} · ${formatNumber(feed.lastNewVouchers)} new`
                    : "Not synced yet"}
                {feed.hoursSinceSync >= 24 ? ` · ${feed.hoursSinceSync} h ago` : ""}
              </p>
            </div>
            <AdminButton variant="soft" onClick={() => sync(feed.id)} loading={pending && busy === feed.id}>
              Check now
            </AdminButton>
            <AdminButton variant="ghost" onClick={() => remove(feed.id)} disabled={pending && busy === feed.id}>
              Remove
            </AdminButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
