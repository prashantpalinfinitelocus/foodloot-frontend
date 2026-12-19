"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAppData } from "@/components/common/app-data";
import { useSessionExpired } from "@/hooks/use-session-expired";
import { settleWithin } from "@/lib/utils/settle";
import type { Reward } from "@/types/rewards";

import { useCatalogueLoader, type CatalogueLoader, type CatalogueQuery } from "./catalogue-source";

/** How long a catalogue page may load before the list stops waiting for it. */
export const CATALOGUE_TIMEOUT_MS = 20_000;

/** A page that never arrived: a dropped connection, or a firewall page in place of the answer (QA B5-01). */
const NOT_LOADED: Awaited<ReturnType<CatalogueLoader>> = {
  ok: false,
  error: { code: "SERVICE_ERROR", message: "We couldn't load the rewards." },
};

export interface CatalogueSeed {
  items: Reward[];
  total: number;
  hasMore: boolean;
}

interface ListState {
  key: string;
  items: Reward[];
  /** Last page loaded; 0 while the first page is on its way. */
  page: number;
  total: number;
  hasMore: boolean;
  /** The first page for these filters could not be loaded. */
  failed?: boolean;
}

function appendNew(items: Reward[], next: Reward[]): Reward[] {
  const known = new Set(items.map((item) => item.id));
  return [...items, ...next.filter((item) => !known.has(item.id))];
}

export interface CatalogueListOptions {
  query: CatalogueQuery;
  /** Extra input that should refetch the list (e.g. the balance when filtering by eligibility). */
  salt?: string;
  /** A first page already in hand; skips the request. */
  seed?: CatalogueSeed | null;
  /** Shows nothing and requests nothing (e.g. a partner without rewards). */
  empty?: boolean;
}

export interface CatalogueList {
  items: Reward[];
  total: number;
  hasMore: boolean;
  /** The first page for the current filters is still loading. */
  loading: boolean;
  loadingMore: boolean;
  /** The first page for the current filters could not be loaded (it was blocked, or the connection failed). */
  failed: boolean;
  loadMore: () => void;
}

/** One paginated catalogue list. Keeps the previous items on screen while new filters load. */
export function useCatalogueList({ query, salt = "", seed, empty = false }: CatalogueListOptions): CatalogueList {
  const load = useCatalogueLoader();
  const { rewards: knownRewards, mergeRewards } = useAppData();
  const onSessionExpired = useSessionExpired();

  const key = empty ? "empty" : `${JSON.stringify(query)}${salt}`;
  const fresh = (previous?: ListState): ListState =>
    empty
      ? { key, items: [], page: 1, total: 0, hasMore: false }
      : seed
        ? { key, items: seed.items, page: 1, total: seed.total, hasMore: seed.hasMore }
        : { key, items: previous?.items ?? [], page: 0, total: previous?.total ?? 0, hasMore: false };

  const [list, setList] = useState<ListState>(() => fresh());
  const [loadingMore, setLoadingMore] = useState(false);
  const request = useRef(0);

  if (list.key !== key) setList(fresh(list));

  const loadPage = useCallback(
    (listKey: string, page: number) => {
      const id = ++request.current;
      void settleWithin(() => load(query, page), CATALOGUE_TIMEOUT_MS, NOT_LOADED).then((result) => {
        if (id !== request.current) return;
        setLoadingMore(false);
        if (!result.ok) {
          onSessionExpired(result.error.code);
          setList((current) =>
            current.key === listKey && current.page === 0 ? { ...current, items: [], page: 1, total: 0, failed: true } : current,
          );
          return;
        }
        const data = result.data;
        mergeRewards(data.rewards);
        setList((current) =>
          current.key !== listKey
            ? current
            : {
                key: listKey,
                items: page === 1 ? data.rewards : appendNew(current.items, data.rewards),
                page: data.page,
                total: data.total,
                hasMore: data.hasMore,
              },
        );
      });
    },
    // `query` is captured through `key`, which changes whenever it does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, load, mergeRewards, onSessionExpired],
  );

  useEffect(() => {
    if (list.key === key && list.page === 0) loadPage(list.key, 1);
  }, [key, list.key, list.page, loadPage]);

  const loading = list.page === 0;
  const loadMore = useCallback(() => {
    if (loading || loadingMore || !list.hasMore) return;
    setLoadingMore(true);
    loadPage(list.key, list.page + 1);
  }, [loading, loadingMore, list.hasMore, list.key, list.page, loadPage]);

  const knownById = useMemo(() => new Map(knownRewards.map((reward) => [reward.id, reward])), [knownRewards]);
  const items = useMemo(() => list.items.map((reward) => knownById.get(reward.id) ?? reward), [list.items, knownById]);

  return { items, total: list.total, hasMore: list.hasMore, loading, loadingMore, failed: Boolean(list.failed), loadMore };
}
