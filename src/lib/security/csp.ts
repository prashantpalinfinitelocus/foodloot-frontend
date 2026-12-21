/**
 * The page Content-Security-Policy. Scripts need the per-request nonce (`strict-dynamic` then lets those scripts load
 * the ones they need, such as Google Analytics), so there is no unsafe-inline or unsafe-eval for scripts. Inline style
 * attributes (React `style={{...}}`) are allowed through style-src-attr only; style elements and stylesheets need the
 * nonce or our own origin.
 */
export function buildCsp(nonce: string, { dev = false }: { dev?: boolean } = {}): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", `'nonce-${nonce}'`],
    "style-src-attr": ["'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https://storage.googleapis.com", "https://*.google-analytics.com", "https://*.googletagmanager.com"],
    "media-src": ["'self'", "blob:", "https://storage.googleapis.com"],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      "https://*.google-analytics.com",
      "https://*.analytics.google.com",
      "https://*.googletagmanager.com",
      "https://firebaseinstallations.googleapis.com",
      "https://fcmregistrations.googleapis.com",
      "https://fcm.googleapis.com",
      ...(dev ? ["ws:", "http:"] : []),
    ],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "frame-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
  };
  return [...Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`), ...(dev ? [] : ["upgrade-insecure-requests"])].join("; ");
}

/** A fresh, unguessable nonce for one response. */
export function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}
