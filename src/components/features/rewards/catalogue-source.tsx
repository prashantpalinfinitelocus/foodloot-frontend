"use client";

import { createContext, useContext } from "react";

import { getCatalogueAction } from "@/actions/rewards.actions";

export type CatalogueLoader = typeof getCatalogueAction;
export type CatalogueQuery = Parameters<CatalogueLoader>[0];

const CatalogueSourceContext = createContext<CatalogueLoader>(getCatalogueAction);

/** Swaps where the catalogue pages come from (tests and the design-review harness). Defaults to the server action. */
export const CatalogueSourceProvider = CatalogueSourceContext.Provider;

export function useCatalogueLoader(): CatalogueLoader {
  return useContext(CatalogueSourceContext);
}
