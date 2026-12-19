function siteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL;
  if (url) return url;
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_SITE_URL must be set for production builds.");
  }
  return "http://localhost:3000";
}

/** Firebase web app settings for push notifications. Push stays off (the prompt is only a browser permission) until all are set. */
const firebase = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
  vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || "",
};

/** Google Analytics. Nothing loads and no event is sent until an ID is set. */
const analytics = {
  gaMeasurementId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "",
  gtmId: process.env.NEXT_PUBLIC_GTM_ID || "",
  /** Shows this build's events in GA4 DebugView. */
  debug: process.env.NEXT_PUBLIC_GA_DEBUG === "true",
};

export const publicEnv = {
  analytics,
  firebase,
  pushEnabled: Object.values(firebase).every(Boolean),
  siteUrl: siteUrl(),
  strapiUrl: process.env.NEXT_PUBLIC_STRAPI_URL || "",
  logApiCalls: process.env.NODE_ENV !== "production",
  /** Dev workaround: send Server Action bodies base64-encoded (see lib/waf-safe/codec.ts). */
  /** Licensed brand fonts (TCCC-UnityText, Better With Bold) are in public/fonts; see docs/FONTS.md. */
  brandFonts: process.env.NEXT_PUBLIC_BRAND_FONTS === "true",
  wafSafeActions: process.env.NEXT_PUBLIC_WAF_SAFE_ACTIONS === "true",
} as const;
