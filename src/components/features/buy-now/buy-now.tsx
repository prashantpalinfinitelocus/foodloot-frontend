"use client";

import { screenKey, useAppView } from "@/components/common/app-view";

import { BuyNowFloater } from "./buy-now-floater";

/** The floating Buy now on every screen of the app, as on the Sprite site; its menu closes when the page changes. */
export function BuyNow() {
  const { view, id } = useAppView();
  return <BuyNowFloater page={screenKey(view, id)} isLoggedIn />;
}
