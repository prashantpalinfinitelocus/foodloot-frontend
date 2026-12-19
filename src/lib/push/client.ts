"use client";

import { publicEnv } from "@/config/env.public";
import { registerDeviceAction, removeDeviceAction } from "@/actions/device.actions";

const SW_URL = "/firebase-messaging-sw.js";
const TOKEN_KEY = "fl.pushToken";

export type PushOutcome = "enabled" | "denied" | "unsupported" | "failed";

/** Push needs the Firebase settings, a service worker and the Notification API (not iOS Safari outside an installed app). */
export function pushSupported(): boolean {
  return (
    publicEnv.pushEnabled &&
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

async function messaging() {
  // Loaded on demand so the Firebase SDK stays out of every page's first download.
  const [{ initializeApp, getApps }, { getMessaging }] = await Promise.all([
    import("firebase/app"),
    import("firebase/messaging"),
  ]);
  const { vapidKey: _vapidKey, ...config } = publicEnv.firebase;
  void _vapidKey;
  const app = getApps()[0] ?? initializeApp(config);
  return getMessaging(app);
}

/** Asks for permission, gets this browser's FCM token and hands it to the backend. */
export async function enablePush(): Promise<PushOutcome> {
  if (!pushSupported()) return "unsupported";
  try {
    const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (permission !== "granted") return "denied";

    const registration = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
    await navigator.serviceWorker.ready;
    const { getToken } = await import("firebase/messaging");
    const token = await getToken(await messaging(), {
      vapidKey: publicEnv.firebase.vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (!token) return "failed";

    const saved = await registerDeviceAction(token);
    if (!saved.ok) return "failed";
    localStorage.setItem(TOKEN_KEY, token);
    return "enabled";
  } catch {
    return "failed";
  }
}

/** Re-sends the stored token after login (a token is per browser, the player may have changed). Quiet when off. */
export async function syncPush(): Promise<void> {
  if (!pushSupported() || Notification.permission !== "granted") return;
  await enablePush();
}

/** Alerts off: tells the backend to stop sending to this browser. */
export async function disablePush(): Promise<void> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return;
  localStorage.removeItem(TOKEN_KEY);
  await removeDeviceAction(token).catch(() => undefined);
}
