/*
 * Runs all Federal (IRS) Dafny live sweeps across TY 2025 OpenReturn scenarios:
 *   1. Core 19 statutes (`sweeps/sweepCore.ts`)
 *   2. Witness stress tests (`sweeps/sweepWitnesses.ts`)
 *   3. Tier-1 Federal statutes (`sweeps/sweepTier1.ts`)
 */

import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const sweeps = [
  join(__dirname, "sweeps/sweepCore.ts"),
  join(__dirname, "sweeps/sweepWitnesses.ts"),
  join(__dirname, "sweeps/sweepTier1.ts"),
];

for (const script of sweeps) {
  console.log(`\n=== Running ${script} ===`);
  execFileSync("npx", ["tsx", script], { stdio: "inherit" });
}
