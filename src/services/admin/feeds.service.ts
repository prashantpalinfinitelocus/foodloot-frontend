import "server-only";

import { ADMIN_API } from "@/constants/admin";
import { adminApi } from "@/lib/admin/api";
import type { VoucherFeed } from "@/types/admin";

import { toFeed, type FeedDto } from "./mappers";

export async function listVoucherFeeds(): Promise<VoucherFeed[]> {
  return ((await adminApi.get<FeedDto[]>(ADMIN_API.feeds)) ?? []).map(toFeed);
}

export interface FeedInput {
  partnerId: string;
  rewardId?: string;
  name?: string;
  url: string;
  accessKey: string;
}

/** Registers a QSR API link (https feed URL + access key, checked every hour). The key is write-only. */
export async function createVoucherFeed(input: FeedInput): Promise<VoucherFeed> {
  return toFeed(
    await adminApi.post<FeedDto>(ADMIN_API.feeds, {
      partner_id: input.partnerId,
      reward_id: input.rewardId || undefined,
      name: input.name || undefined,
      url: input.url,
      access_key: input.accessKey,
    }),
  );
}

export async function deleteVoucherFeed(id: string): Promise<void> {
  await adminApi.post(ADMIN_API.feedDelete(id));
}

/** "Check now": pulls new vouchers from the feed immediately. */
export async function syncVoucherFeed(id: string): Promise<VoucherFeed> {
  return toFeed(await adminApi.post<FeedDto>(ADMIN_API.feedSync(id)));
}
