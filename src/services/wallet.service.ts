import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import { backendApi } from "@/lib/api/server-api";
import type {
  Transaction,
  TransactionKind,
  Wallet,
  WalletDto,
  WalletEntriesPageDto,
  WalletEntryDto,
} from "@/types/wallet";

const PAGE_SIZE = 200;
const MAX_PAGES = 5;

const REASON_TITLES: Record<NonNullable<WalletEntryDto["reason"]>, string> = {
  code_redeemed: "Code added",
  reward_claim: "Reward claimed",
  loot_claim: "Loot claimed",
};

export function toTransaction(dto: WalletEntryDto): Transaction {
  const kind: TransactionKind = dto.kind === "debit" ? "spent" : "earned";
  const amount = Math.abs(dto.amount ?? 0);
  return {
    id: dto.id,
    kind,
    title: dto.title || (dto.reason ? REASON_TITLES[dto.reason] : "") || (kind === "earned" ? "Points added" : "Points spent"),
    detail: dto.reference ? `Ref ${dto.reference}` : "",
    reference: dto.reference || undefined,
    points: kind === "earned" ? amount : -amount,
    at: dto.created_at ?? "",
  };
}

export async function getWalletEntries(type?: TransactionKind): Promise<Transaction[]> {
  const entries: Transaction[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const dto = await backendApi.get<WalletEntriesPageDto>(API_ENDPOINTS.wallet.entries, {
      query: { type, page, page_size: PAGE_SIZE },
    });
    const items = dto.items ?? [];
    entries.push(...items.map(toTransaction));
    const total = dto.total ?? entries.length;
    if (items.length < PAGE_SIZE || entries.length >= total) break;
  }
  return entries;
}

export async function getWallet(): Promise<Wallet> {
  const [dto, transactions] = await Promise.all([
    backendApi.get<WalletDto>(API_ENDPOINTS.wallet.summary),
    getWalletEntries(),
  ]);
  return {
    balance: dto.balance ?? 0,
    transactions,
    totalEarned: dto.total_earned ?? 0,
    totalSpent: dto.total_spent ?? 0,
    lootProgress: dto.loot_progress ?? 0,
    lootThreshold: dto.loot_threshold || undefined,
  };
}
