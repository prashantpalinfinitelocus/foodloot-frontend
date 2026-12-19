"use client";

import { useEffect, useEffectEvent, useRef } from "react";

import { useAppData } from "@/components/common/app-data";
import { useAppView } from "@/components/common/app-view";
import { ANALYTICS_SCREENS } from "@/constants/analytics";
import { useTrackOnce } from "@/hooks/use-track-once";
import { clearUser, identifyUser, setUserProperties, trackEvent } from "@/lib/analytics/gtag";
import { lifetimePoints, pointsBand } from "@/lib/analytics/progress";
import { currentScreen, enterScreen, takeCodeEntryPoint } from "@/lib/analytics/visit";
import { pushOptIn } from "@/lib/analytics/push";

/** A win still usable today; one without an expiry date counts as active. */
const isActive = (validTill: string) => !(Date.parse(validTill) + 24 * 60 * 60 * 1000 <= Date.now());

/**
 * Reports who the signed-in user is and each screen they open. One place for all the screens, so a view event goes
 * out once per visit to a screen, however the screen re-renders, reloads its data or changes its filters. Draws nothing.
 */
export function AppAnalytics() {
  const { view, id } = useAppView();
  const data = useAppData();
  const { user, balance, config } = data;
  const region = config?.region?.group;
  const lifetime = lifetimePoints(data);

  // Right after a claim the balance is already down while the wallet's history is still loading. This total never
  // goes down, so that moment is passed over.
  const highest = useRef(0);
  useEffect(() => {
    highest.current = Math.max(highest.current, lifetime);
    identifyUser(user.id);
    setUserProperties({
      user_region: region,
      points_balance: balance,
      points_band: pointsBand(balance),
      lifetime_points: highest.current,
    });
  }, [user.id, region, balance, lifetime]);

  const syncPushOptIn = useEffectEvent(() => setUserProperties({ push_opt_in: pushOptIn() }));
  useEffect(() => {
    syncPushOptIn();
    return clearUser;
  }, []);

  const trackView = () => {
    const previous = currentScreen();
    const entryPoint = takeCodeEntryPoint();
    enterScreen(ANALYTICS_SCREENS[view]);

    switch (view) {
      case "home": {
        const unlocked = data.lootUnlocked && !data.lootClaim;
        const homeState = unlocked ? "loot_unlocked" : balance > 0 ? "has_points" : "new_user";
        trackEvent("home_view", { home_state: homeState, points_balance: balance });
        break;
      }
      case "enterCode":
        trackEvent("code_entry_view", { entry_point: entryPoint });
        break;
      case "whereIsMyCode":
        trackEvent("where_is_my_code_view", {});
        break;
      case "rewards":
        trackEvent("reward_catalogue_view", { view: "accordion", user_region: region });
        break;
      case "rewardsTier": {
        const tier = id?.split("?")[0];
        if (tier === "treat" || tier === "bite" || tier === "feast") {
          trackEvent("reward_catalogue_view", { view: tier, user_region: region });
        }
        break;
      }
      case "myWins": {
        const expired = data.wins.filter((win) => !isActive(win.validTill)).length;
        trackEvent("my_wins_view", { active_rewards_count: Math.max(0, data.winsTotal - expired) });
        break;
      }
      case "loot": {
        const known = id && [...data.loot.options.map((option) => option.partnerId), ...data.partners.map((item) => item.id)].includes(id);
        // A claimed Loot goes straight on to its codes, so its page is never seen.
        if (data.lootClaim && !known) break;
        trackEvent("loot_page_view", {
          entry_source: previous === "home" || previous === "rewards" ? previous : undefined,
          loot_status: data.lootUnlocked ? "unlocked" : "locked",
          partner_name: known ? data.partnerById(id).name : undefined,
        });
        break;
      }
      case "campaignEnded":
        trackEvent("campaign_ended_view", {});
        break;
    }
  };
  // A tier or a partner's Loot is a page of its own; any other change of `id` (a filter, a notice) is the same screen.
  useTrackOnce(view === "rewardsTier" || view === "loot" ? `${view}:${id ?? ""}` : view, trackView);

  return null;
}
