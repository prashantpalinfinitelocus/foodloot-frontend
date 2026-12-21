export const STRAPI_API_PREFIX = "/api";

export const HTTP_METHODS = ["GET", "POST", "PUT"] as const;

export const CATALOGUE_SORTS = ["points_asc", "points_desc", "value_asc", "value_desc"] as const;

export type CatalogueSort = (typeof CATALOGUE_SORTS)[number];

const segment = (value: string) => encodeURIComponent(value);

export const API_ENDPOINTS = {
  strapi: {
    collection: (pluralApiId: string) => `/${pluralApiId}`,
    document: (pluralApiId: string, documentId: string) => `/${pluralApiId}/${segment(documentId)}`,
    single: (singularApiId: string) => `/${singularApiId}`,
  },

  auth: {
    requestOtp: "/auth/otp/request",
    verifyOtp: "/auth/otp/verify",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
  },
  config: "/config",
  user: {
    me: "/me",
    updateMe: "/me/update",
    onboarding: "/me/onboarding",
    address: "/me/address",
    devices: "/me/devices",
    removeDevice: "/me/devices/remove",
    answers: "/me/answers",
  },
  code: {
    redeem: "/codes/redeem",
    allowance: "/codes/allowance",
    redeemStatus: (idempotencyKey: string) => `/codes/redeem/${segment(idempotencyKey)}`,
  },
  rewards: {
    partners: "/partners",
    homePartners: "/home/partners",
    list: "/rewards",
    detail: (rewardId: string) => `/rewards/${segment(rewardId)}`,
    claim: (rewardId: string) => `/rewards/${segment(rewardId)}/claim`,
    wins: "/wins",
  },
  loot: {
    page: "/loot",
    claim: "/loot/claim",
  },
  wallet: {
    summary: "/wallet",
    entries: "/wallet/entries",
  },
  content: {
    faqs: "/content/faqs",
  },
  media: "/media",
  track: (event: string) => `/track/${segment(event)}`,
} as const;
