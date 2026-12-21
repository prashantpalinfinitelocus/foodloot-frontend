"use client";

import { useState } from "react";

import { PartnerLogoImage } from "@/components/common/brand/partner-logo-image";
import { useAppData } from "@/components/common/app-data";
import { ViewButton } from "@/components/common/app-view";
import { GiftIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useTrackOnce } from "@/hooks/use-track-once";
import { trackEvent } from "@/lib/analytics/gtag";
import { currentTier } from "@/lib/analytics/progress";
import { formatNumber } from "@/lib/utils/format";
import { haptic } from "@/lib/utils/haptics";
import type { Partner } from "@/types/partners";
import type { Transaction } from "@/types/wallet";

import { LootPath, PATH_TIMING } from "./loot-path";
import { PointsOdometer } from "./points-odometer";

type Tab = "progress" | "claimed";

const claimedDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Newest first. */
export function claimedEntries(transactions: readonly Transaction[]): Transaction[] {
  return transactions.filter((item) => item.kind === "spent").sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** The partner a ledger line is about, matched on the name its title starts with ("Domino's · ₹150 off"). */
export function partnerForEntry(title: string, partners: readonly Partner[]): Partner | undefined {
  const normalise = (value: string) => value.toLowerCase().replace(/[’']/g, "");
  const text = normalise(title);
  return partners.find((partner) => partner.name && text.includes(normalise(partner.name)));
}

export function WalletScreen() {
  const data = useAppData();
  const { balance } = data;
  const [tab, setTab] = useState<Tab>("progress");
  useTrackOnce(tab, () =>
    trackEvent("wallet_view", { tab, points_balance: balance, current_tier: currentTier(data) }),
  );

  return (
    <div className="flex flex-1 flex-col">
      {/* The band and the tabs stay under the sticky header while the list scrolls. Windows too short to spare the room
          (a phone held sideways) let them scroll away. The padding hides rows right under the tabs; the negative margin
          keeps the list where the design has it. */}
      <div
        data-testid="wallet-sticky"
        className="top-[59px] z-20 -mb-3 bg-background pb-3 max-md:[@media(min-height:560px)]:sticky sm:top-[79px] md:[@media(min-height:640px)]:sticky"
      >
        <section
          aria-labelledby="wallet-heading"
          className="rounded-b-[28px] bg-charcoal pt-0 pb-6 text-white short:pb-4 md:rounded-b-[32px] md:pt-3 md:pb-10"
        >
          {/* Desktop: everything centred in the band (title, drums, POINTS underneath). */}
          <Container width="content" className="md:flex md:flex-col md:items-center">
            <Heading
              id="wallet-heading"
              as="h1"
              size="sm"
              className="text-xl leading-6 tracking-[0.045em] text-white md:text-2xl md:leading-[29px]"
            >
              My wallet
            </Heading>
            {/* Keyed by tab: switching Progress / Claimed replays the roll-up every time. */}
            <PointsOdometer key={tab} value={balance} animate={tab === "progress"} className="mt-2 md:mt-2.5" />
          </Container>
        </section>
        <Container width="content" className="pt-[22px] short:pt-4 md:max-w-[1168px] md:pt-12 dtiny:pt-5">
          <SegmentedControl
            label="Show"
            value={tab}
            onChange={(next) => {
              if (next !== tab) {
                haptic("tap");
                // The tabs stay in reach mid-list: the other tab starts from its top.
                window.scrollTo({ top: 0 });
              }
              setTab(next);
            }}
            className="md:mx-auto md:w-[480px] md:gap-[5px] md:rounded-[20px] md:p-[5px] md:[&>button]:h-[50px] md:[&>button]:rounded-[15px] md:[&>button]:text-sm md:[&>button]:tracking-[0.06em]"
            options={[
              { value: "progress", label: "Progress" },
              { value: "claimed", label: "Claimed" },
            ]}
          />
        </Container>
      </div>

      <Container width="content" className="flex-1 pb-8 short:pb-4 md:max-w-[1168px] md:pb-0">
        {/* Keyed by tab so the entrance plays on every switch; Figma: Dissolve, 250ms, ease-out. */}
        <div key={tab} className="animate-dissolve">
          {tab === "progress" ? <LootPath className="mt-5 short:mt-3 md:mt-[30px]" /> : <ClaimedList />}
        </div>
      </Container>
    </div>
  );
}

function ClaimedList() {
  const { transactions, partners: contentPartners, rewards = [], wins = [], partnerById } = useAppData();
  const winByRef = new Map(wins.filter((win) => win.ref).map((win) => [win.ref, win]));
  // Every partner the user has seen, including ones created in the admin that are not in the content list.
  const ids = [...new Set([...contentPartners.map((p) => p.id), ...rewards.map((r) => r.partnerId), ...wins.map((w) => w.partnerId)])];
  const partners = ids.map((id) => partnerById(id));
  const entries = claimedEntries(transactions);

  if (entries.length === 0) {
    return (
      <div className="mt-5 flex animate-wallet-drop flex-col items-center rounded-2xl bg-surface px-6 py-10 text-center md:mx-auto md:mt-[25px] md:max-w-[720px] md:rounded-[20px]">
        <GiftIcon className="size-10 text-muted" />
        <p className="mt-3 text-base font-semibold text-ink">Nothing claimed yet</p>
        <p className="mt-1 text-xs text-muted">Rewards you claim with your Points show up here.</p>
        <ViewButton view="rewards" cta="see_rewards" className={buttonVariants({ size: "md", className: "mt-5" })}>
          See rewards
        </ViewButton>
      </div>
    );
  }

  return (
    <ul className="mt-5 divide-y divide-[#e6e6e6] rounded-2xl bg-surface px-4 py-1 md:mx-auto md:mt-[25px] md:max-w-[720px] md:rounded-[20px] md:px-5 md:py-[5px]">
      {entries.map((item, index) => {
        // The ledger line has no partner or offer of its own: its reference ties it to the win it paid for.
        const win = item.reference ? winByRef.get(item.reference) : undefined;
        const partner = win ? partnerById(win.partnerId) : partnerForEntry(item.title, partners);
        const heading = win ? [partner?.name, win.title].filter(Boolean).join(" · ") : item.title;
        return (
          // Rows drop in from the top of the list down, newest first (the Progress path runs the other way).
          <li
            key={item.id}
            className="flex animate-wallet-drop items-center gap-3 py-3 md:gap-[15px] md:py-[15px]"
            style={{ animationDelay: `${index * PATH_TIMING.rowStagger}ms` }}
          >
            {partner?.logo ? (
              <PartnerLogoImage
                logo={partner.logo}
                unoptimized={partner.logoRemote}
                className="size-10 shrink-0 bg-white shadow-[1px_2px_6px_rgb(0_0_0/0.15)] md:size-[50px]"
              />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-brand md:size-[50px]">
                <GiftIcon className="size-5" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-base leading-[1.4] font-semibold text-ink">{heading}</span>
              <span className="mt-1 block text-xs leading-[18px] text-muted md:text-sm md:leading-[21px]">claimed · {claimedDate.format(new Date(item.at))}</span>
            </span>
            <span className="shrink-0 text-lg leading-[1.2] font-bold text-black tabular-nums md:text-2xl">
              −{formatNumber(Math.abs(item.points))}
              <span className="sr-only"> Points</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
