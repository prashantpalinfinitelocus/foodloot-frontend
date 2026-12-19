"use client";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { formatNumber, formatRupees, formatShortDate } from "@/lib/utils/format";
import type { LootClaim, PartnerId, Reward, Win } from "@/types/rewards";

import { OfferCardFace, type OfferCardFaceProps, type OfferTileSize } from "./offer-card-face";

export type { OfferTileDimmed, OfferTileSize } from "./offer-card-face";

export interface OfferTileProps extends Omit<OfferCardFaceProps, "partner"> {
  partnerId: PartnerId;
  /** The reward own card picture (backend image_url); replaces the partner scene when present. */
  imageUrl?: string;
}

/** The face of a card for one of the catalogue's partners (logo and scene come from the app data). */
export function OfferTile({ partnerId, imageUrl, ...face }: OfferTileProps) {
  const { partnerById } = useAppData();
  const partner = partnerById(partnerId);
  const withImage = imageUrl ? { ...partner, scene: { src: imageUrl, width: 466, height: 280 }, sceneRemote: true } : partner;
  return <OfferCardFace partner={withImage} {...face} />;
}

function pointsLabel(reward: Reward): string {
  if (reward.stock === "soldOut") return reward.unavailableLabel ?? "Sold out";
  return `${formatNumber(reward.points)} Points`;
}

export interface RewardCardProps {
  reward: Reward;
  size?: OfferTileSize;
}

export function RewardCard({ reward, size = "regular" }: RewardCardProps) {
  const { open } = useAppView();
  const { balance, loot, lootClaim } = useAppData();
  // One Loot per person: once it is claimed, every Loot card shows as used up.
  const lootUsed = reward.tier === "loot" && (lootClaim !== null || loot.alreadyClaimed);
  const soldOut = lootUsed || reward.stock === "soldOut";
  const shortBy = reward.points - balance;
  const short = !soldOut && shortBy > 0;
  const openReward = () =>
    reward.tier === "loot" ? open("loot", reward.partnerId) : open("rewardDetail", reward.id);

  return (
    <OfferTile
      partnerId={reward.partnerId}
      imageUrl={reward.imageUrl}
      tier={reward.tier}
      size={size}
      dimmed={soldOut || short}
      stubMuted={short}
      offer={`${reward.title} ${reward.subtitle}`.trim()}
      note={reward.stock === "few" ? <span className="font-semibold text-brand">Only a few left</span> : undefined}
      stub={lootUsed ? "Claimed" : short ? `${formatNumber(shortBy)} more Points needed` : pointsLabel(reward)}
      onClick={openReward}
    />
  );
}

export function WinCard({ win }: { win: Win }) {
  const { open } = useAppView();
  return (
    <OfferTile
      partnerId={win.partnerId}
      tier={win.tier}
      offer={`${win.title} ${win.subtitle}`.trim()}
      note={win.validTill ? `Valid till ${formatShortDate(win.validTill)}` : undefined}
      stub="View code"
      onClick={() => open("winDetail", win.id)}
    />
  );
}

/** The claimed Loot in My wins: one card for all its codes, which are together on the Loot claimed page. */
export function LootWinCard({ loot }: { loot: LootClaim }) {
  const { open } = useAppView();
  const codes = loot.rewards.length;
  return (
    <OfferTile
      partnerId={loot.partnerId}
      tier="loot"
      offer={`${formatRupees(loot.total)} Loot · ${codes} ${codes === 1 ? "code" : "codes"}`}
      note={loot.validTill ? `Valid till ${formatShortDate(loot.validTill)}` : undefined}
      stub={codes === 1 ? "View code" : "View codes"}
      onClick={() => open("lootClaimed")}
    />
  );
}
