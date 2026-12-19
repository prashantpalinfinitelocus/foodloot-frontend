import Link from "next/link";

import { ADMIN_ROUTES } from "@/constants/admin";
import { limitLabel } from "@/lib/admin/reward-list";
import { formatNumber } from "@/lib/admin/format";
import { regionsLabel } from "@/lib/admin/vouchers-overview";
import type { AdminPartner, RewardRow } from "@/types/admin";

import { DataTable, EmptyRow, Meter, Td, Th } from "./data-table";
import { ChevronRightIcon } from "./icons";
import { PartnerLogo } from "./partner-logo";
import { RewardStatusDot, TierPill } from "./pill";


/** The reward's card picture with the partner's logo badge on its corner (Figma 02). */
export function RewardImage({ imageUrl, partnerName, color, logoUrl }: { imageUrl?: string; partnerName: string; color?: string; logoUrl?: string }) {
  return (
    <span className="relative size-12 shrink-0" aria-hidden>
      <span className="block size-12 overflow-hidden rounded-xl bg-(--a-fill)">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin-entered links can be on any host
          <img src={imageUrl} alt="" className="size-full object-cover" />
        ) : null}
      </span>
      <PartnerLogo name={partnerName} color={color} logoUrl={logoUrl} size="sm" className="absolute -bottom-1 -right-1 size-5 border border-white text-[10px]" />
    </span>
  );
}

/** Stock bar tone: red at or under the reward's low-stock level, amber within twice that, else dark. */
export function stockTone(row: Pick<RewardRow, "stock" | "stockLow" | "lowStockLevel">): "dark" | "amber" | "red" {
  if (row.stock === 0 || row.stockLow || (row.lowStockLevel > 0 && row.stock <= row.lowStockLevel)) return "red";
  if (row.lowStockLevel > 0 && row.stock <= row.lowStockLevel * 2) return "amber";
  return "dark";
}

export function RewardsTable({ rows, partners, regionLabel }: { rows: RewardRow[]; partners: AdminPartner[]; regionLabel: Record<string, string> }) {
  const color = new Map(partners.map((p) => [p.id, p.brandColor || "#6b6b6b"]));
  const logo = new Map(partners.map((p) => [p.id, p.logoUrl]));
  const max = Math.max(1, ...rows.map((r) => r.stock));
  return (
    <DataTable className="min-w-[560px] table-fixed">
      <thead>
        <tr>
          <Th>Reward</Th>
          {/* Narrower screens drop Tier (the tabs show it) and Limit (on the reward page) so the name keeps room. */}
          <Th className="hidden w-[84px] md:table-cell">Tier</Th>
          <Th className="w-[108px] sm:w-[124px]">Cost</Th>
          <Th className="hidden w-[140px] xl:table-cell">Limit</Th>
          <Th className="w-[128px] sm:w-[140px]">Stock left</Th>
          <Th className="w-[104px]">Status</Th>
          <Th className="w-6 pr-0">
            <span className="sr-only">Open</span>
          </Th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? <EmptyRow colSpan={7}>No rewards match. Try another tab or clear the search.</EmptyRow> : null}
        {rows.map((row) => {
          return (
            <tr key={row.id} className="h-20">
              <Td>
                <Link href={ADMIN_ROUTES.reward(row.id)} className="flex items-center gap-4">
                  <RewardImage imageUrl={row.imageUrl} partnerName={row.partnerName} color={color.get(row.partnerId)} logoUrl={logo.get(row.partnerId) || undefined} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-base font-medium leading-[1.4]">{row.offerText}</span>
                    <span className="truncate text-xs text-(--a-muted)">
                      {row.partnerName} · {regionsLabel(row.regions, regionLabel)}
                    </span>
                  </span>
                </Link>
              </Td>
              <Td className="hidden md:table-cell">
                <TierPill tier={row.tier} />
              </Td>
              <Td className="font-medium">{formatNumber(row.pointsCost)} Points</Td>
              <Td className="hidden whitespace-nowrap text-xs text-(--a-muted) xl:table-cell">{limitLabel(row)}</Td>
              <Td>
                <div className="flex flex-col gap-2">
                  <span className="font-medium leading-none">{formatNumber(row.stock)}</span>
                  <Meter value={row.stock} max={max} tone={stockTone(row)} />
                </div>
              </Td>
              <Td>
                <RewardStatusDot status={row.displayStatus} />
              </Td>
              <Td className="pr-0 text-(--a-muted)">
                <Link href={ADMIN_ROUTES.reward(row.id)} aria-label={`Open ${row.offerText}`} className="flex justify-end">
                  <ChevronRightIcon />
                </Link>
              </Td>
            </tr>
          );
        })}
      </tbody>
    </DataTable>
  );
}
