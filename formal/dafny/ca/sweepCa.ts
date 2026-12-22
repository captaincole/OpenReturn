/*
 * Runs each California (FTB) Dafny sweep in `sweeps/` across the TY 2025 OpenReturn
 * scenarios. All sweeps run, also after a failure; the exit code is 1 when one fails.
 */

import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const sweepsDir = join(dirname(fileURLToPath(import.meta.url)), "sweeps");
const scripts = readdirSync(sweepsDir)
  .filter((name) => /^sweep.*\.ts$/.test(name))
  .sort();

const failed = scripts.filter((name) => {
  console.log(`\n=== Running ${name} ===`);
  return spawnSync("npx", ["tsx", join(sweepsDir, name)], { stdio: "inherit" }).status !== 0;
});

console.log(`\n${scripts.length - failed.length} of ${scripts.length} sweeps passed.`);
if (failed.length > 0) {
  console.error(`Failed: ${failed.join(", ")}`);
  process.exit(1);
}
