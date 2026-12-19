"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { AdminOptions } from "@/types/admin";

const OptionsContext = createContext<AdminOptions | null>(null);

/** Hands the lists from GET /admin/options (tiers, regions, statuses, report periods) to client components. */
export function AdminOptionsProvider({ options, children }: { options: AdminOptions; children: ReactNode }) {
  return <OptionsContext.Provider value={options}>{children}</OptionsContext.Provider>;
}

export function useAdminOptions(): AdminOptions {
  const options = useContext(OptionsContext);
  if (!options) throw new Error("useAdminOptions must be used inside <AdminOptionsProvider>");
  return options;
}

export const regionLabels = (options: AdminOptions): Record<string, string> => Object.fromEntries(options.regions.map((r) => [r.value, r.label]));
