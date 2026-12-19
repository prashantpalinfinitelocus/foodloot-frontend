import type { ReactNode } from "react";

import { Breadcrumb, type Crumb } from "./breadcrumb";

/** Figma titles are 40px, and 32px on the edit-reward and Vouchers frames (their titles are long or sit beside a row of actions). */
export function PageHeader({ title, subtitle, actions, breadcrumb, size = "lg", align = "end" }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; breadcrumb?: Crumb[]; size?: "lg" | "md"; align?: "end" | "center" }) {
  return (
    <div className="flex flex-col gap-4">
      {breadcrumb ? <Breadcrumb items={breadcrumb} /> : null}
      {/* The actions sit under the title (and wrap) whenever beside it the title would get narrower than 300px. */}
      <header className={`flex flex-col gap-4 md:flex-row md:flex-wrap md:gap-6 ${align === "center" ? "md:items-center" : "md:items-end"}`}>
        <div className="flex min-w-0 flex-1 flex-col gap-1 md:min-w-[300px]">
          <h1 className={`admin-title leading-[1.1] text-(--a-ink) ${size === "md" ? "text-[26px] sm:text-[32px]" : "text-[30px] sm:text-[40px]"}`}>{title}</h1>
          {subtitle ? <p className="text-base leading-[1.4] text-(--a-muted)">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-3 md:shrink-0 md:flex-nowrap">{actions}</div> : null}
      </header>
    </div>
  );
}
