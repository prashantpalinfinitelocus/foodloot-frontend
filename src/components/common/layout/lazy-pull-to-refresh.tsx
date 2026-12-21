"use client";

import dynamic from "next/dynamic";

/** Loaded after the page, so it adds nothing to any screen's first load. */
export const LazyPullToRefresh = dynamic(() => import("./pull-to-refresh").then((mod) => mod.PullToRefresh), { ssr: false });
