/*
 * Full formal verification gate:
 *   1. Confirm `formal/generated/*.types.lean` matches live `engine/src/` files.
 *   2. Run `lake build` on all Lean proofs (`formal/proofs/All.lean`).
 *   3. Fail if `#print axioms` reports any `sorryAx`.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const formalDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const elanLake = path.join(os.homedir(), ".elan", "bin", "lake");
const lakeBin = existsSync(elanLake) ? elanLake : "lake";

execFileSync(process.execPath, [path.join(formalDir, "scripts", "extract.mjs"), "--check"], {
  cwd: formalDir,
  stdio: "inherit",
});

const result = spawnSync(lakeBin, ["build"], {
  cwd: formalDir,
  encoding: "utf8",
});

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

const combined = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
if (combined.includes("sorryAx")) {
  console.error("Formal verification failed: proof depends on sorryAx.");
  process.exit(1);
}

console.log("Formal verification passed.");
