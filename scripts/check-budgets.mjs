import { readFile, readdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const BUDGET_KB = 180;
const WARN_RATIO = 0.9;
// The signed-in app lives in the (app) route group: Home at `/`, and each hamburger-menu screen at its own address.
const ROUTES = ["/(app)/page", "/(app)/wallet/page", "/(app)/profile/page", "/_not-found/page"];

const NEXT_DIR = join(process.cwd(), ".next");
const APP_DIR = join(NEXT_DIR, "server/app");

async function findClientManifests(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await findClientManifests(full)));
    else if (entry.name.endsWith("_client-reference-manifest.js")) found.push(full);
  }
  return found;
}

let buildManifest;
try {
  buildManifest = JSON.parse(await readFile(join(NEXT_DIR, "build-manifest.json"), "utf8"));
} catch {
  console.error("✗ .next/build-manifest.json not found. Run `pnpm build` first.");
  process.exit(1);
}

globalThis.__RSC_MANIFEST = {};
for (const file of await findClientManifests(APP_DIR)) {
  await import(pathToFileURL(file).href);
}
const clientManifests = globalThis.__RSC_MANIFEST;

let failed = false;

for (const route of ROUTES) {
  const manifest = clientManifests[route];
  if (!manifest) {
    console.error(`✗ ${route}: no client reference manifest under ${relative(process.cwd(), APP_DIR)}`);
    console.error(`  known routes: ${Object.keys(clientManifests).join(", ")}`);
    failed = true;
    continue;
  }

  const chunks = new Set([
    ...buildManifest.rootMainFiles,
    ...Object.values(manifest.entryJSFiles ?? {}).flat(),
  ]);

  let bytes = 0;
  for (const chunk of chunks) {
    const contents = await readFile(join(NEXT_DIR, chunk));
    bytes += gzipSync(contents, { level: 9 }).length;
  }

  const kb = bytes / 1000;
  const label = `${kb.toFixed(1)} kB / ${BUDGET_KB} kB`;
  if (kb > BUDGET_KB) {
    console.error(`✗ ${route}: ${label}`);
    failed = true;
  } else if (kb > BUDGET_KB * WARN_RATIO) {
    console.warn(`! ${route}: ${label} (over ${WARN_RATIO * 100}% of budget; trim before it blocks a push)`);
  } else {
    console.log(`✓ ${route}: ${label}`);
  }
}

if (failed) {
  console.error("\nFirst-load JS budget exceeded.");
  console.error("Move work to a Server Component or next/dynamic before raising the budget.");
  process.exit(1);
}
