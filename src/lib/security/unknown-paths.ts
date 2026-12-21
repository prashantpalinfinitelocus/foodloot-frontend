/**
 * Addresses the site never serves. Without this a probe for `/.env` or `/package.json` fell through to the `[...missing]`
 * page and got 200 with the app shell, which scanners report as an exposed file even though no file was read.
 */

/** Never public, whatever the folder: secrets, VCS data, logs, backups, server-side scripts and config. */
const NEVER_PUBLIC_EXTENSIONS: ReadonlySet<string> = new Set([
  "env", "git", "yml", "yaml", "log", "bak", "sql", "ini", "conf", "config", "lock", "toml", "pem", "key", "php", "asp", "aspx", "jsp", "cgi", "sh",
]);

/** Project files that sit at the repo root and must never be reachable. */
const NEVER_PUBLIC_FILES: ReadonlySet<string> = new Set(["/package.json", "/tsconfig.json", "/next.config.ts", "/pnpm-lock.yaml"]);

/**
 * Files that really are served from public/ or by a route handler and reach the proxy (the matcher already skips images,
 * fonts and videos). A new one has to be added here: src/lib/security/unknown-paths.test.ts fails until it is.
 */
export const PUBLIC_FILES: ReadonlySet<string> = new Set([
  "/firebase-messaging-sw.js",
  "/fonts/brand-fonts.css",
  "/robots.txt",
  "/sitemap.xml",
]);

/** Static assets Next serves (or refuses) itself; the proxy matcher skips these too. */
const STATIC_EXTENSIONS: ReadonlySet<string> = new Set(["png", "jpg", "jpeg", "gif", "svg", "webp", "avif", "ico", "mp4", "webm", "woff", "woff2"]);

/** Every admin page and route handler (src/app/admin). src/lib/security/unknown-paths.test.ts checks this against the folders. */
export const ADMIN_PATHS: readonly RegExp[] = [
  /^\/admin$/,
  /^\/admin\/(?:login|session-expired|card-preview|audit|report)$/,
  /^\/admin\/rewards(?:\/[^/]+)?$/,
  /^\/admin\/vouchers(?:\/(?:lookup|add))?$/,
  /^\/admin\/vouchers\/check\/[^/]+$/,
  /^\/admin\/partners\/[^/]+$/,
];

function extensionOf(path: string): string | undefined {
  return /\.([^./]+)$/.exec(path.slice(path.lastIndexOf("/") + 1))?.[1]?.toLowerCase();
}

/** True for an address that is not a page, a public file or an admin screen. `path` is decoded and has no trailing slash. */
export function isUnknownPath(path: string): boolean {
  if (path.startsWith("/_next/")) return false;
  if (!path.startsWith("/.well-known/") && path.split("/").some((segment) => segment.startsWith("."))) return true;
  if (NEVER_PUBLIC_FILES.has(path.toLowerCase())) return true;
  if (path === "/admin" || path.startsWith("/admin/")) return !ADMIN_PATHS.some((pattern) => pattern.test(path));
  const extension = extensionOf(path);
  if (!extension) return false; // a page address: the `[...missing]` handling in src/proxy.ts covers it
  if (NEVER_PUBLIC_EXTENSIONS.has(extension)) return true;
  return !path.startsWith("/.well-known/") && !STATIC_EXTENSIONS.has(extension) && !PUBLIC_FILES.has(path);
}
