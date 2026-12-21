/*
 * Extracts and prints every active RuleChoice / RuleOverride directly from the
 * compiled standalone Dafny JS bundle(s) (`formal/dafny/generated/IrsChecker.js`
 * and/or `formal/dafny/generated/CaChecker.js`).
 *
 * Usage:
 *   node formal/dafny/scripts/listConflicts.mjs
 *   node formal/dafny/scripts/listConflicts.mjs --irs
 *   node formal/dafny/scripts/listConflicts.mjs --ca
 *   node formal/dafny/scripts/listConflicts.mjs --substantive
 *   node formal/dafny/scripts/listConflicts.mjs --irs-over-statute
 *   node formal/dafny/scripts/listConflicts.mjs --json
 */

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __dirname = dirname(fileURLToPath(import.meta.url));
const worktreeRoot = resolve(__dirname, "../../..");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const onlyIrs = process.argv.includes("--irs");
const onlyCa = process.argv.includes("--ca");
const onlyIrsOverStatute = process.argv.includes("--irs-over-statute");
const onlySubstantive = process.argv.includes("--substantive");
const asJson = process.argv.includes("--json");

const bundles = [
  { key: "irs", moduleName: "IrsChecker", path: resolve(__dirname, "../generated/IrsChecker.js") },
  { key: "ca", moduleName: "CaChecker", path: resolve(__dirname, "../generated/CaChecker.js") },
].filter((b) => {
  if (onlyIrs && b.key !== "irs") return false;
  if (onlyCa && b.key !== "ca") return false;
  return existsSync(b.path);
});

if (bundles.length === 0) {
  console.log("No compiled jurisdiction bundles found in formal/dafny/generated/. Run `verify.mjs` first.");
  process.exit(0);
}

const records = [];
for (const b of bundles) {
  const code = readFileSync(b.path, "utf8");
  const mods = vm.runInNewContext(`${code}\n;({ ${b.moduleName} })`, {
    require: formalReq,
    console,
    process,
    Buffer,
  });
  const raw = mods[b.moduleName].__default.ActiveRuleConflicts();
  for (let i = 0; i < raw.length; i++) {
    const r = raw[i];
    const s = (v) => v.toVerbatimString(false);
    records.push({
      jurisdiction: b.key,
      id: s(r.dtor_id),
      moduleName: s(r.dtor_moduleName),
      kind: s(r.dtor_kind),
      chosenLabel: s(r.dtor_chosenLabel),
      rejectedLabel: s(r.dtor_rejectedLabel),
      chosenSource: s(r.dtor_chosenSource),
      rejectedSource: s(r.dtor_rejectedSource),
      whenScope: s(r.dtor_whenScope),
      reason: s(r.dtor_reason),
    });
  }
}

// Enforce unique conflict IDs across all loaded jurisdictions
const ids = records.map((r) => r.id);
if (new Set(ids).size !== ids.length) {
  const seen = new Set();
  const dups = ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
  console.error("ERROR: duplicate conflict IDs found:", dups);
  process.exit(1);
}

let filtered = records;
if (onlyIrsOverStatute) {
  filtered = filtered.filter((r) => r.chosenSource.startsWith("irs-") && r.rejectedSource.startsWith("usc-"));
}
if (onlySubstantive) {
  filtered = filtered.filter(
    (r) =>
      ["partial_conflict", "full_conflict", "scrivener"].includes(r.kind) ||
      (r.kind === "choice" &&
        !/RoundHalfUp|Truncate|FloorCap|PrintedFormFactor|PrintedDailyFactor|Scale10000|HalfUp|4Dec|FourDecimal|ThreeDecimal|ExactRational|ExactFraction|SingleStepExact/i.test(
          `${r.chosenLabel}${r.rejectedLabel}${r.id}`,
        )),
  );
}

if (asJson) {
  console.log(JSON.stringify(filtered, null, 2));
  process.exit(0);
}

const scopeTag = onlyIrs ? " [IRS]" : onlyCa ? " [CA]" : "";
console.log(
  `Active in-code rule conflicts${scopeTag} (${filtered.length}${onlyIrsOverStatute ? " where IRS form/inst overrides literal USC text" : onlySubstantive ? " substantive legal conflicts for Neon High adjudication" : ` of ${records.length} total`}):\n`,
);

for (const r of filtered) {
  console.log(`[${r.id}] ${r.moduleName} (${r.kind})`);
  console.log(`  Follow:   ${r.chosenLabel}  <-- ${r.chosenSource}`);
  console.log(`  Not:      ${r.rejectedLabel}  <-- ${r.rejectedSource}`);
  console.log(`  When:     ${r.whenScope}`);
  console.log(`  Reason:   ${r.reason}\n`);
}
