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
].filter((bundle) => {
  if (onlyIrs && bundle.key !== "irs") return false;
  if (onlyCa && bundle.key !== "ca") return false;
  return existsSync(bundle.path);
});

if (bundles.length === 0) {
  console.log(
    "No compiled jurisdiction bundles found in formal/dafny/generated/. Run `verify.mjs` first.",
  );
  process.exit(0);
}

const records = [];
for (const bundle of bundles) {
  const code = readFileSync(bundle.path, "utf8");
  const mods = vm.runInNewContext(`${code}\n;({ ${bundle.moduleName} })`, {
    require: formalReq,
    console,
    process,
    Buffer,
  });
  const raw = mods[bundle.moduleName].__default.ActiveRuleConflicts();
  for (let i = 0; i < raw.length; i++) {
    const record = raw[i];
    const text = (value) => value.toVerbatimString(false);
    records.push({
      jurisdiction: bundle.key,
      id: text(record.dtor_id),
      moduleName: text(record.dtor_moduleName),
      kind: text(record.dtor_kind),
      chosenLabel: text(record.dtor_chosenLabel),
      rejectedLabel: text(record.dtor_rejectedLabel),
      chosenSource: text(record.dtor_chosenSource),
      rejectedSource: text(record.dtor_rejectedSource),
      whenScope: text(record.dtor_whenScope),
      reason: text(record.dtor_reason),
    });
  }
}

// Enforce unique conflict IDs across all loaded jurisdictions
const ids = records.map((record) => record.id);
if (new Set(ids).size !== ids.length) {
  const seen = new Set();
  const dups = ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
  console.error("ERROR: duplicate conflict IDs found:", dups);
  process.exit(1);
}

let filtered = records;
if (onlyIrsOverStatute) {
  filtered = filtered.filter(
    (record) => record.chosenSource.startsWith("irs-") && record.rejectedSource.startsWith("usc-"),
  );
}
if (onlySubstantive) {
  filtered = filtered.filter(
    (record) =>
      ["partial_conflict", "full_conflict", "scrivener"].includes(record.kind) ||
      (record.kind === "choice" &&
        !/RoundHalfUp|Truncate|FloorCap|PrintedFormFactor|PrintedDailyFactor|Scale10000|HalfUp|4Dec|FourDecimal|ThreeDecimal|ExactRational|ExactFraction|SingleStepExact/i.test(
          `${record.chosenLabel}${record.rejectedLabel}${record.id}`,
        )),
  );
}

function printList() {
  const scopeTag = onlyIrs ? " [IRS]" : onlyCa ? " [CA]" : "";
  console.log(
    `Active in-code rule conflicts${scopeTag} (${filtered.length}${onlyIrsOverStatute ? " where IRS form/inst overrides literal USC text" : onlySubstantive ? " substantive legal conflicts for Neon High adjudication" : ` of ${records.length} total`}):\n`,
  );

  for (const record of filtered) {
    console.log(`[${record.id}] ${record.moduleName} (${record.kind})`);
    console.log(`  Follow:   ${record.chosenLabel}  <-- ${record.chosenSource}`);
    console.log(`  Not:      ${record.rejectedLabel}  <-- ${record.rejectedSource}`);
    console.log(`  When:     ${record.whenScope}`);
    console.log(`  Reason:   ${record.reason}\n`);
  }
}

// No process.exit here: it cuts off output that a pipe has not taken yet.
if (asJson) console.log(JSON.stringify(filtered, null, 2));
else printList();
