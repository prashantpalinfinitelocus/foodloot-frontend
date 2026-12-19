/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";

import { adminLogoutAction } from "@/actions/admin/auth.actions";
import { CAMPAIGN } from "@/constants/admin";
import { campaignProgress } from "@/lib/admin/campaign";
import type { AdminUser } from "@/types/admin";

import { AdminMobileNav } from "./admin-mobile-nav";
import { LogoutIcon } from "./icons";
import { SidebarNav } from "./sidebar-nav";

function CampaignCard({ now }: { now: Date }) {
  const progress = campaignProgress(now);
  const live = progress.phase === "live";
  const headline =
    progress.phase === "upcoming" ? `Starts ${CAMPAIGN.startLabel}` : progress.phase === "ended" ? "Campaign ended" : `Day ${progress.day} of ${progress.totalDays}`;
  const label = live ? "Campaign live" : progress.phase === "upcoming" ? "Campaign soon" : "Campaign over";
  return (
    <div className="flex items-center gap-3 px-3">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className={`size-2 rounded-full ${live ? "bg-(--a-green)" : "bg-(--a-on-dark-2)"}`} aria-hidden />
          <p className="whitespace-nowrap text-[11px] font-bold uppercase leading-[1.4] tracking-[0.6px] text-(--a-on-dark-2)">{label}</p>
        </div>
        <p className="whitespace-nowrap text-[15px] font-medium leading-[1.4] text-white">{headline}</p>
        <div className="h-2 w-full rounded-xl bg-(--a-on-dark-line)">
          <div className="h-2 rounded-xl bg-(--a-red)" style={{ width: `${Math.round(progress.ratio * 100)}%` }} />
        </div>
        <p className="text-xs leading-[1.4] text-(--a-on-dark-2)">Ends {CAMPAIGN.endLabel}</p>
      </div>
      <div className="relative h-[78px] w-6 shrink-0 overflow-hidden" aria-hidden>
        <img src="/admin/coke-bottle.png" alt="" className="absolute left-[-40.07%] top-[-7.77%] h-[112.26%] w-[175.56%] max-w-none" />
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex flex-col gap-2 px-3">
      <img src="/admin/coca-cola-logo.svg" alt="Coca-Cola" width={96} height={29.313} className="h-[29.313px] w-24" />
      <p className="whitespace-nowrap text-xs font-bold uppercase leading-[1.4] tracking-[0.72px] text-(--a-on-dark-2)">Food Loot admin</p>
    </div>
  );
}

/** What the sidebar holds: the brand, the pages, the campaign and the signed-in admin. Also the mobile menu's contents. */
function SidebarContent({ admin, now }: { admin: AdminUser; now: Date }) {
  return (
    <>
      <Brand />
      <div className="flex-1">
        <SidebarNav />
      </div>
      <div className="h-px w-full bg-(--a-on-dark-line)" />
      <CampaignCard now={now} />
      <div className="flex items-center gap-2 px-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className={`truncate font-medium leading-[1.3] text-white ${(admin.name || admin.email).length > 12 ? "text-sm" : "text-base"}`} title={admin.email}>
            {admin.name || admin.email}
          </p>
        </div>
        <form action={adminLogoutAction}>
          <button type="submit" aria-label="Log out" className="cursor-pointer text-(--a-on-dark-2) hover:text-white">
            <LogoutIcon />
          </button>
        </form>
      </div>
    </>
  );
}

/**
 * Sidebar + main card, the frame every admin screen sits in (Figma 1280 desktop, 12px page padding). Below 1024px the
 * sidebar becomes a top bar whose menu button opens the same contents as a drawer.
 */
export function AdminShell({ admin, now, children }: { admin: AdminUser; now: Date; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col gap-2 bg-(--a-page) p-2 sm:gap-3 sm:p-3 lg:flex-row lg:items-start">
      {/* The menu button sits on the left, the side its drawer opens from. */}
      <header className="sticky top-2 z-30 flex h-14 items-center gap-2 rounded-2xl bg-linear-to-b from-[#2b2b2b] to-[#1c1c1c] py-2 pr-4 pl-2 sm:top-3 lg:hidden">
        <AdminMobileNav>
          <SidebarContent admin={admin} now={now} />
        </AdminMobileNav>
        <div className="flex items-center gap-3">
          <img src="/admin/coca-cola-logo.svg" alt="Coca-Cola" width={72} height={22} className="h-[22px] w-[72px]" />
          <p className="whitespace-nowrap text-[11px] font-bold uppercase leading-[1.4] tracking-[0.66px] text-(--a-on-dark-2)">Food Loot admin</p>
        </div>
      </header>
      <aside className="sticky top-3 hidden h-[calc(100vh-24px)] w-56 shrink-0 flex-col gap-8 rounded-3xl bg-linear-to-b from-[#2b2b2b] to-[#1c1c1c] px-4 py-6 lg:flex">
        <SidebarContent admin={admin} now={now} />
      </aside>
      <main className="flex min-h-[calc(100vh-88px)] min-w-0 flex-1 flex-col gap-6 rounded-3xl bg-white px-4 pb-10 pt-6 shadow-(--a-elev-1) sm:gap-8 sm:px-6 sm:pb-12 sm:pt-8 lg:min-h-[calc(100vh-24px)]">{children}</main>
    </div>
  );
}
