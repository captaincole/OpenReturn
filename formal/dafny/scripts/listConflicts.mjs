/*
 * Extracts and prints every active RuleChoice / RuleOverride directly from each
 * compiled per-statute Dafny JS bundle (`formal/dafny/generated/<scope>/<id>.js`).
 *
 * Usage:
 *   node formal/dafny/scripts/listConflicts.mjs
 *   node formal/dafny/scripts/listConflicts.mjs --irs
 *   node formal/dafny/scripts/listConflicts.mjs --ca
 *   node formal/dafny/scripts/listConflicts.mjs --statute=irc-164
 *   node formal/dafny/scripts/listConflicts.mjs --substantive
 *   node formal/dafny/scripts/listConflicts.mjs --irs-over-statute
 *   node formal/dafny/scripts/listConflicts.mjs --json
 */

import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listStatutes, loadStatuteBundle } from "./statutes.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dafnyRoot = resolve(__dirname, "..");
const worktreeRoot = resolve(__dirname, "../../..");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const onlyIrs = process.argv.includes("--irs");
const onlyCa = process.argv.includes("--ca");
const statuteArg = process.argv.find((arg) => arg.startsWith("--statute="))?.split("=")[1] ?? null;
const onlyIrsOverStatute = process.argv.includes("--irs-over-statute");
const onlySubstantive = process.argv.includes("--substantive");
const asJson = process.argv.includes("--json");

const scope = onlyIrs ? "irs" : onlyCa ? "ca" : "all";
const statutes = listStatutes(scope, statuteArg, dafnyRoot).filter((entry) =>
  existsSync(entry.bundleFile),
);

if (statutes.length === 0) {
  if (asJson) {
    console.log("[]");
  } else {
    console.log(
      "No compiled statute bundles found in formal/dafny/generated/. Run `verify.mjs` first.",
    );
  }
  process.exit(0);
}

const records = [];
for (const statute of statutes) {
  const { defaults } = loadStatuteBundle(statute, formalReq);
  const conflictFn =
    defaults?.ConflictRecords ?? defaults?.AllConflictRecords ?? defaults?.ModuleConflictRecords;
  if (typeof conflictFn !== "function") continue;
  const raw = conflictFn.call(defaults);
  for (let i = 0; i < raw.length; i++) {
    const record = raw[i];
    const text = (value) => value.toVerbatimString(false);
    records.push({
      jurisdiction: statute.jurisdiction,
      statuteId: statute.id,
      id: text(record.dtor_id),
      moduleName: text(record.dtor_moduleName),
      kind: text(record.dtor_kind),
      summary: record.dtor_summary ? text(record.dtor_summary) : "",
      chosenLabel: text(record.dtor_chosenLabel),
      rejectedLabel: text(record.dtor_rejectedLabel),
      chosenStatement: record.dtor_chosenStatement ? text(record.dtor_chosenStatement) : "",
      rejectedStatement: record.dtor_rejectedStatement ? text(record.dtor_rejectedStatement) : "",
      chosenSource: text(record.dtor_chosenSource),
      rejectedSource: text(record.dtor_rejectedSource),
      whenScope: text(record.dtor_whenScope),
      reason: text(record.dtor_reason),
    });
  }
}

// Enforce unique conflict IDs across all loaded statutes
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
  const scopeTag = statuteArg ? ` [${statuteArg}]` : onlyIrs ? " [IRS]" : onlyCa ? " [CA]" : "";
  console.log(
    `Active in-code rule conflicts${scopeTag} (${filtered.length}${onlyIrsOverStatute ? " where IRS form/inst overrides literal USC text" : onlySubstantive ? " substantive legal conflicts for adjudication" : ` of ${records.length} total`}):\n`,
  );

  for (const record of filtered) {
    console.log(`[${record.id}] ${record.moduleName} (${record.kind})`);
    if (record.summary) console.log(`  Summary:  ${record.summary}`);
    console.log(
      `  Used:     ${record.chosenStatement || record.chosenLabel}  [${record.chosenSource}]`,
    );
    console.log(
      `  Other:    ${record.rejectedStatement || record.rejectedLabel}  [${record.rejectedSource}]`,
    );
    console.log(`  Scenario: ${record.whenScope}`);
    console.log(`  Why:      ${record.reason}\n`);
  }
}

// No process.exit here: it cuts off output that a pipe has not taken yet.
if (asJson) console.log(JSON.stringify(filtered, null, 2));
else printList();
