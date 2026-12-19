"use client";

import { useEffect, useState } from "react";

import { useAppData } from "@/components/common/app-data";
import type { Win } from "@/types/rewards";

/**
 * The win a page's address names. Wins load a page at a time, so an older one (a refresh, a shared link) may not
 * be loaded yet: the next pages load until it turns up, there are none left, or a request fails.
 */
export function useWinLookup(winId: string | undefined): { win: Win | undefined; searching: boolean } {
  const { wins, winsHasMore, winsLoading, loadMoreWins } = useAppData();
  const win = winId ? wins.find((item) => item.id === winId) : undefined;
  const [failed, setFailed] = useState(false);
  const searching = Boolean(winId) && !win && winsHasMore && !failed;

  useEffect(() => {
    if (!searching || winsLoading) return;
    void loadMoreWins().then((loaded) => {
      if (!loaded) setFailed(true);
    });
  }, [searching, winsLoading, loadMoreWins]);

  return { win, searching };
}
