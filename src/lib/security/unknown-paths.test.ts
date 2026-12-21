// @vitest-environment node
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { isUnknownPath, ADMIN_PATHS, PUBLIC_FILES } from "./unknown-paths";

const root = process.cwd();

/** Every file under a folder, as an address relative to it. */
function walk(dir: string, base = ""): string[] {
  return fs.readdirSync(path.join(dir, base), { withFileTypes: true }).flatMap((entry) => {
    const relative = `${base}/${entry.name}`;
    return entry.isDirectory() ? walk(dir, relative) : [relative];
  });
}

describe("isUnknownPath", () => {
  it.each([
    "/.env", "/.env.local", "/.git/config", "/a/.hidden/x", "/.DS_Store", "/package.json", "/tsconfig.json", "/next.config.ts",
    "/pnpm-lock.yaml", "/foo.txt", "/x/backup.bak", "/dump.sql", "/a/b.yml", "/app.log", "/index.php", "/x.ASPX", "/run.sh",
    "/cert.pem", "/id.key", "/settings.ini", "/site.conf", "/Cargo.lock", "/a.toml", "/admin/nope", "/admin/rewards/a/b", "/admin/x.php",
  ])("answers %s as unknown", (p) => expect(isUnknownPath(p)).toBe(true));

  it.each([
    "/", "/wallet", "/terms-of-use", "/rewards/abc", "/.well-known/security.txt", "/.well-known/assetlinks.json", "/_next/static/chunks/a.js",
    "/images/a.png", "/fonts/x.woff2", "/videos/a.mp4", "/icon.png", "/favicon.ico", "/admin", "/admin/login", "/admin/rewards/r1",
    "/admin/rewards/new", "/admin/vouchers/check/b1", "/admin/partners/new", "/admin/report", "/admin/session-expired",
  ])("leaves %s alone", (p) => expect(isUnknownPath(p)).toBe(false));

  it("still serves every real file in public/ that reaches the proxy", () => {
    // the proxy matcher skips images, fonts and videos by extension; anything else in public/ must be listed in PUBLIC_FILES
    const reaching = walk(path.join(root, "public")).filter((f) => !f.includes("/.") && !/\.(?:png|jpe?g|gif|svg|webp|avif|ico|mp4|webm|woff2?)$/.test(f));
    for (const file of reaching) expect(isUnknownPath(file), file).toBe(false);
    expect(PUBLIC_FILES.has("/fonts/brand-fonts.css")).toBe(true);
  });

  it("serves the generated files at the site root", () => {
    for (const generated of ["/robots.txt", "/sitemap.xml", "/firebase-messaging-sw.js"]) expect(isUnknownPath(generated), generated).toBe(false);
  });

  it("knows every admin page and route handler in src/app/admin", () => {
    const entries = walk(path.join(root, "src/app/admin")).filter((f) => /\/(?:page\.tsx|route\.ts)$/.test(f));
    expect(entries.length).toBeGreaterThan(10);
    for (const entry of entries) {
      const address = `/admin${entry.replace(/\/(?:page\.tsx|route\.ts)$/, "").replace(/\/\([^/]+\)/g, "").replace(/\[[^\]]+\]/g, "x")}`;
      expect(ADMIN_PATHS.some((pattern) => pattern.test(address)), address).toBe(true);
    }
  });
});
