"use client";

import dynamic from "next/dynamic";

export const LazyAppScreens = dynamic(() => import("./app-screens").then((mod) => mod.AppScreens));
