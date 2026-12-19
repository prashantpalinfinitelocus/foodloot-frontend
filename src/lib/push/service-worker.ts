/**
 * The service worker that shows push notifications, as plain JavaScript text. It handles the `push` event itself
 * rather than loading the Firebase SDK (an extra download from Google on every start), so it works with the
 * `notification` + `fcm_options.link` messages the backend sends.
 */
export const PUSH_SERVICE_WORKER = `
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) { return; }
  const note = payload.notification || {};
  const data = payload.data || {};
  const link = (payload.fcmOptions && payload.fcmOptions.link) || data.link || "/";
  event.waitUntil(self.registration.showNotification(note.title || "Food Loot", {
    body: note.body || "",
    icon: "/icon.png",
    badge: "/icon.png",
    data: { link },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || "/";
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of open) {
      if (new URL(client.url).origin === self.location.origin && "navigate" in client) {
        await client.navigate(link);
        return client.focus();
      }
    }
    return self.clients.openWindow(link);
  })());
});
`;
