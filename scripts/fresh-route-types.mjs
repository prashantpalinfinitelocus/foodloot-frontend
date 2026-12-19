import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";

rmSync(".next/types", { recursive: true, force: true });

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const { status, error } = spawnSync(process.execPath, [next, "typegen"], {
  stdio: "inherit",
});
if (error) console.error(`fresh-route-types: ${error.message}`);
process.exit(status ?? 1);
