"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { Assets } from "@/constants/assets";
import { resolveAssets } from "@/lib/media/resolve-assets";

const AssetsContext = createContext<Assets>(resolveAssets([]));

export function AssetsProvider({ assets, children }: { assets: Assets; children: ReactNode }) {
  return <AssetsContext.Provider value={assets}>{children}</AssetsContext.Provider>;
}

export function useAssets(): Assets {
  return useContext(AssetsContext);
}
