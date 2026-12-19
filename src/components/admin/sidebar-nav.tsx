"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ADMIN_ROUTES } from "@/constants/admin";
import { cn } from "@/lib/utils/cn";

import { AuditIcon, OverviewIcon, RewardsIcon, VouchersIcon } from "./icons";

const ITEMS = [
  { label: "Overview", href: ADMIN_ROUTES.home, Icon: OverviewIcon, exact: true },
  { label: "Rewards", href: ADMIN_ROUTES.rewards, Icon: RewardsIcon, exact: false },
  { label: "Vouchers", href: ADMIN_ROUTES.vouchers, Icon: VouchersIcon, exact: false },
  { label: "Audit log", href: ADMIN_ROUTES.audit, Icon: AuditIcon, exact: false },
];

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Programme" className="flex flex-col gap-1">
      <p className="px-3 pb-1 text-xs font-bold uppercase leading-[1.4] tracking-[0.72px] text-(--a-on-dark-2)">Programme</p>
      {ITEMS.map(({ label, href, Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-10 items-center gap-3 rounded-xl px-3 text-base font-medium leading-[1.4]",
              active
                ? "bg-(--a-on-dark-fill) text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                : "text-(--a-on-dark-2) hover:text-white",
            )}
          >
            <Icon className={active ? "text-(--a-red)" : undefined} />
            <span className="min-w-0 flex-1">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
