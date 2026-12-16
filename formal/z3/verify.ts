/*
 * Runs the Z3 SMT-LIB 2 verification suite on the 2025 SALT cap and replays
 * Z3's counterexamples against the real TypeScript implementation in
 * engine/src/federal/schedule-a/saltCap.ts.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { saltCap } from "../../engine/src/federal/schedule-a/saltCap.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const smtFile = path.join(here, "saltCap.smt2");

const expectedVerdicts: Record<string, "unsat" | "sat"> = {
  CHECK_1_BOUNDS: "unsat",
  CHECK_2_MONOTONICITY: "unsat",
  CHECK_3_SINGLE_ROUND_EQUIVALENCE: "sat",
  CHECK_4A_BOUND_65_CENTS: "sat",
  CHECK_4B_TIGHT_BOUND_70_CENTS: "unsat",
  CHECK_5_NAIVE_MFS_MISREADING: "sat",
};

function parseVerdicts(output: string): Record<string, string> {
  const lines = output.split(/\r?\n/).map((line) => line.trim());
  const verdicts: Record<string, string> = {};
  for (let i = 0; i < lines.length; i += 1) {
    const label = lines[i];
    if (label in expectedVerdicts) {
      verdicts[label] = lines[i + 1] ?? "";
    }
  }
  return verdicts;
}

const rawOutput = execFileSync("z3", [smtFile], { encoding: "utf8" });
console.log(rawOutput.trim());

const verdicts = parseVerdicts(rawOutput);
for (const [checkName, expected] of Object.entries(expectedVerdicts)) {
  assert.equal(
    verdicts[checkName],
    expected,
    `${checkName}: expected ${expected}, got ${verdicts[checkName]}`,
  );
}

/* Replay Z3's double-rounding counterexamples against the real TypeScript function. */
const mfs250017 = saltCap(250017, "married_filing_separately");
const mfs250018 = saltCap(250018, "married_filing_separately");
assert.equal(mfs250017, 19998);
assert.equal(mfs250018, 19998);

console.log("\nTypeScript replay confirmed:");
console.log(`  saltCap(250017, MFS) = $${mfs250017} (exact statute: $19,997.45, drift +$0.55)`);
console.log(`  saltCap(250018, MFS) = $${mfs250018} (exact statute: $19,997.30, drift +$0.70)`);
console.log("\nAll Z3 checks and TypeScript replays passed.");
