export type TransactionKind = "earned" | "spent";

export interface Transaction {
  id: string;
  kind: TransactionKind;
  title: string;
  detail: string;
  /** The backend reference, shared with the win it paid for. */
  reference?: string;
  points: number;
  at: string;
}

export interface Wallet {
  balance: number;
  transactions: Transaction[];
  totalEarned: number;
  totalSpent: number;
  lootProgress: number;
  lootThreshold?: number;
}

export interface WalletDto {
  balance?: number;
  coin_name?: string;
  loot_progress?: number;
  loot_threshold?: number;
  loot_value_inr?: number;
  total_earned?: number;
  total_spent?: number;
  valid_till?: string;
}

export interface WalletEntryDto {
  id: string;
  kind: "credit" | "debit";
  amount?: number;
  balance_after?: number;
  title?: string;
  reason?: "code_redeemed" | "reward_claim" | "loot_claim";
  reference?: string;
  created_at?: string;
}

export interface WalletEntriesPageDto {
  items?: WalletEntryDto[];
  page?: number;
  page_size?: number;
  total?: number;
}
