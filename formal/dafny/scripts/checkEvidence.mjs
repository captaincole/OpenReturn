/*
 * Lists each recorded conflict that departs from the standard order of authority
 * (statute, then regulation, then form and instructions), and checks that
 * CONFLICT_ADJUDICATIONS.md links published evidence for it (see CONFLICTS.md).
 *
 * A departure with no link fails when its module is converted (it declares its
 * numbers with StatuteNumber). In any other module it is printed as a note.
 *
 * Usage: node formal/dafny/scripts/checkEvidence.mjs [--scope=all|irs|ca]
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listJurisdictionModuleFiles } from "./checkWiring.mjs";

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const dafnyRoot = resolve(scriptsDir, "..");

const scope = process.argv.find((arg) => arg.startsWith("--scope="))?.split("=")[1] ?? "all";
if (!["all", "irs", "ca"].includes(scope)) {
  console.error(`Unknown --scope=${scope} (expected all, irs, or ca)`);
  process.exit(1);
}

const STATUTE = 0;
const REGULATION = 1;
const FORM = 2;

/* The highest authority that a source names. A source can name several texts. */
function authority(source) {
  if (/usc-26-|ca-rtc-|IRC §|R&TC §/.test(source)) return STATUTE;
  if (/cfr-26-|CFR|CCR|Treas\. Reg\./.test(source)) return REGULATION;
  return FORM;
}

const departs = (record) => authority(record.chosenSource) > authority(record.rejectedSource);

/* The part of the ledger about one conflict: its headed section, or its table rows. */
function ledgerEntry(ledger, id) {
  const lines = ledger.split("\n");
  const start = lines.findIndex((line) => /^#+ /.test(line) && line.includes(id));
  if (start < 0)
    return lines.filter((line) => line.startsWith("|") && line.includes(id)).join("\n");
  const next = lines.findIndex((line, index) => index > start && /^#{1,3} /.test(line));
  return lines.slice(start, next < 0 ? undefined : next).join("\n");
}

function readConflicts(jurisdiction) {
  const args = [join(scriptsDir, "listConflicts.mjs"), `--${jurisdiction}`, "--json"];
  return JSON.parse(execFileSync(process.execPath, args, { encoding: "utf8" }));
}

function checkJurisdiction(jurisdiction) {
  const files = listJurisdictionModuleFiles(jurisdiction);
  if (files.length === 0) return { total: 0, departures: [] };
  const converted = new Set(
    files
      .filter((file) => readFileSync(file, "utf8").includes("StatuteNumber("))
      .map((file) => basename(file, ".dfy")),
  );
  const ledgerPath = join(dafnyRoot, jurisdiction, "CONFLICT_ADJUDICATIONS.md");
  const ledger = existsSync(ledgerPath) ? readFileSync(ledgerPath, "utf8") : "";
  const records = readConflicts(jurisdiction);
  const departures = records.filter(departs).map((record) => ({
    ...record,
    hasEvidence: /https?:\/\//.test(ledgerEntry(ledger, record.id)),
    isConverted: converted.has(record.moduleName),
  }));
  return { total: records.length, departures };
}

const results = (scope === "all" ? ["irs", "ca"] : [scope]).map(checkJurisdiction);
const total = results.reduce((sum, result) => sum + result.total, 0);
const departures = results.flatMap((result) => result.departures);
const missing = departures.filter((departure) => !departure.hasEvidence);
const failing = missing.filter((departure) => departure.isConverted);

const describe = ({ id, moduleName, kind }) => `  - ${id} (${moduleName}, ${kind})`;

console.log(
  `Conflicts recorded: ${total}. Departures from statute > regulation > instructions: ${departures.length}, ${missing.length} without published evidence.`,
);
if (failing.length > 0) {
  console.error(`Evidence check FAILED: ${failing.length} departure(s) in converted modules:`);
  console.error(failing.map(describe).join("\n"));
  process.exit(1);
}
if (missing.length > 0) {
  console.log("Link evidence in CONFLICT_ADJUDICATIONS.md when the module is converted:");
  console.log(missing.map(describe).join("\n"));
}
console.log(`Evidence check PASSED (scope=${scope})`);
