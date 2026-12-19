import type { Region } from "@/constants/admin";
import type { AdminBatch, AdminPartner, AdminReward, AdminStock, BatchStatus } from "@/types/admin";

import { formatDate, formatNumber } from "./format";

/** One brand card on the Vouchers page: stock across the partner's rewards (Figma 05). */
export interface PartnerCard {
  partnerId: string;
  name: string;
  logoUrl: string;
  color: string;
  /** The card picture of the partner's first reward that has one, else "". */
  imageUrl: string;
  available: number;
  issued: number;
  expiringSoon: number;
  showLowStock: boolean;
}

/** One row of the uploads table. `available` and `expiresAt` are read from the vouchers of the upload. */
export interface UploadRow {
  id: string;
  fileName: string;
  status: BatchStatus;
  rewardId: string;
  partnerId: string;
  partnerName: string;
  /** "₹100 off on ₹299" for one reward, "3 rewards" for a multi-reward file. */
  offer: string;
  createdAt: string;
  regions: string;
  total: number;
  available: number;
  expiresAt?: string;
}

export const inRegion = (reward: Pick<AdminReward, "regions">, region: Region | undefined): boolean => !region || region === "all" || reward.regions.includes("all") || reward.regions.includes(region);

export function regionsLabel(regions: Region[], labels: Record<string, string>): string {
  if (regions.length === 0 || regions.includes("all")) return labels.all ?? "All India";
  return regions.map((r) => labels[r] ?? r).join(", ");
}

export function buildPartnerCards(input: {
  partners: AdminPartner[];
  rewards: AdminReward[];
  stock: AdminStock[];
  issuedByPartner: Record<string, number>;
  region?: Region;
}): PartnerCard[] {
  const { partners, rewards, stock, issuedByPartner, region } = input;
  const cards: PartnerCard[] = [];
  for (const partner of partners) {
    const own = rewards.filter((r) => r.partnerId === partner.id && inRegion(r, region));
    if (own.length === 0) continue;
    const ids = new Set(own.map((r) => r.id));
    const mine = stock.filter((s) => ids.has(s.rewardId));
    cards.push({
      partnerId: partner.id,
      name: partner.name,
      logoUrl: partner.logoUrl,
      color: partner.brandColor || "#6b6b6b",
      imageUrl: own.find((r) => r.imageUrl)?.imageUrl ?? "",
      available: mine.reduce((sum, s) => sum + s.available, 0),
      issued: issuedByPartner[partner.id] ?? 0,
      expiringSoon: mine.reduce((sum, s) => sum + s.expiringSoon, 0),
      showLowStock: partner.showLowStock,
    });
  }
  return cards;
}

/** "21,410 issued · nothing expiring soon" under a brand card's big number. */
export function cardSubline(card: Pick<PartnerCard, "issued" | "expiringSoon">): string {
  return `${formatNumber(card.issued)} issued${card.expiringSoon > 0 ? "" : " · nothing expiring soon"}`;
}

export function buildUploadRows(input: {
  batches: AdminBatch[];
  partners: AdminPartner[];
  rewards: AdminReward[];
  availability: Record<string, { available: number; expiresAt?: string }>;
  regionLabels: Record<string, string>;
  region?: Region;
}): UploadRow[] {
  const { batches, partners, rewards, availability, regionLabels, region } = input;
  const rewardById = new Map(rewards.map((r) => [r.id, r]));
  const rows: UploadRow[] = [];
  for (const batch of batches) {
    const ids = batch.rewards.length ? batch.rewards.map((r) => r.rewardId) : batch.rewardId ? [batch.rewardId] : [];
    const own = ids.map((id) => rewardById.get(id)).filter((r): r is AdminReward => Boolean(r));
    if (region && own.length > 0 && !own.some((r) => inRegion(r, region))) continue;
    const regions = [...new Set(own.flatMap((r) => r.regions))] as Region[];
    const single = own.length === 1 ? own[0] : undefined;
    const stat = availability[batch.id];
    rows.push({
      id: batch.id,
      fileName: batch.fileName,
      status: batch.status,
      rewardId: batch.rewardId || (ids.length === 1 ? (ids[0] ?? "") : ""),
      partnerId: batch.partnerId || own[0]?.partnerId || "",
      partnerName: partners.find((p) => p.id === (batch.partnerId || own[0]?.partnerId))?.name ?? "",
      offer: single?.offerText ?? (batch.rewards.length === 1 ? (batch.rewards[0]?.rewardName ?? "") : batch.rewards.length > 1 ? `${batch.rewards.length} rewards` : ""),
      createdAt: batch.createdAt,
      regions: regionsLabel(regions, regionLabels),
      total: batch.validRows,
      available: stat?.available ?? 0,
      expiresAt: stat?.expiresAt,
    });
  }
  return rows;
}

/** "₹100 off on ₹299 · Domino's · 2 Jul 2027 · Delhi NCR, Mumbai" under an upload's name. */
export const uploadSubline = (row: Pick<UploadRow, "offer" | "partnerName" | "createdAt" | "regions">): string =>
  [row.offer, row.partnerName, formatDate(row.createdAt), row.regions].filter((part) => part && part !== "–").join(" · ");

export type UploadState = { tone: "dark" | "grey" | "amber"; label: string };

export function uploadState(row: Pick<UploadRow, "status" | "available" | "total">): UploadState {
  if (row.status === "staged") return { tone: "amber", label: "Waiting for review" };
  if (row.status === "cancelled") return { tone: "grey", label: "Cancelled" };
  return row.available > 0 ? { tone: "dark", label: "Live" } : { tone: "grey", label: "None left" };
}
