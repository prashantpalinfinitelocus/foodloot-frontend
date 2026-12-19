/** Public legal pages. They sit outside the signed-in app, so anyone can open them without logging in. */
export const LEGAL_ROUTES = {
  terms: "/terms-and-conditions",
  termsOfUse: "/terms-of-use",
  /** Redirects to the Data Trust Center (`PRIVACY_POLICY_URL`). */
  privacy: "/privacy-policy",
} as const;

/** Coca-Cola's Data Trust Center: the Privacy Policy used by every Coca-Cola campaign. */
export const PRIVACY_POLICY_URL = "https://datatrust.coca-cola.com/xg/en#global-privacy-notices";
