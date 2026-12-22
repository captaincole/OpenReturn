/*
 * Compares each number in a statute module with the official text it cites.
 *
 * A module declares its numbers as
 *   const CREDIT_h2 := StatuteNumber(2200, "$2,200", IrsSourceIds.USC_s24__h_2)
 * and this check fails when:
 *   1. the cited block does not print the quoted text,
 *   2. the quoted text does not hold the value,
 *   3. a declaration is not in the form above, so it cannot be checked,
 *   4. the module has a number other than 0 or 1 outside such a declaration.
 *
 * A module with no StatuteNumber is not converted yet: it is counted, not failed.
 *
 * Usage: node formal/dafny/scripts/checkNumbers.mjs [--scope=all|irs|ca]
 */

import { readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { listJurisdictionModuleFiles, stripComments } from "./checkWiring.mjs";
import { resolveMainRepoRoot, resolveRepoFile } from "./generateSourceIds.mjs";

const dafnyRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_IDS = { irs: "irs/IrsSourceIds.dfy", ca: "ca/CaSourceIds.dfy" };
const LAW_FILES = { "usc-26": "federal.db", "cfr-26": "federal.db", "ca-rtc": "ca.db" };

const DECLARATION =
  /const\s+(\w+)\s*(?::\s*StatuteNumber\s*)?:=\s*StatuteNumber\(\s*(-?\d+)\s*,\s*"([^"]*)"\s*,\s*(?:Irs|Ca)SourceIds\.(\w+)\s*\)/g;

const scope = process.argv.find((arg) => arg.startsWith("--scope="))?.split("=")[1] ?? "all";
if (!["all", "irs", "ca"].includes(scope)) {
  console.error(`Unknown --scope=${scope} (expected all, irs, or ca)`);
  process.exit(1);
}

const lineAt = (text, index) => text.slice(0, index).split("\n").length;
const oneLine = (text) => text.replace(/\s+/g, " ");
const numbersIn = (text) =>
  (text.match(/\d[\d,]*/g) ?? []).map((digits) => Number(digits.replaceAll(",", "")));

/* True when the text prints the quote and no digit continues it: "$2,20" is not in "$2,200". */
function prints(text, quote) {
  const escaped = oneLine(quote).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\d,.])${escaped}(?![\\d]|[,.]\\d)`).test(oneLine(text));
}

function readConstants(jurisdiction) {
  const source = readFileSync(join(dafnyRoot, SOURCE_IDS[jurisdiction]), "utf8");
  return new Map(
    [...source.matchAll(/const (\w+): string := "([^"]+)"/g)].map(([, name, id]) => [name, id]),
  );
}

function openTexts() {
  const root = resolveMainRepoRoot();
  const open = new Map();
  const database = (path) => {
    if (!open.has(path)) {
      open.set(path, new DatabaseSync(resolveRepoFile(path, root), { readOnly: true }));
    }
    return open.get(path);
  };
  return (blockId) => {
    const law = Object.entries(LAW_FILES).find(([prefix]) => blockId.startsWith(prefix))?.[1];
    const path = law ? `canon/.data/law/${law}` : "canon/.data/corpus.db";
    const row = database(path)
      .prepare("SELECT text FROM ref_blocks WHERE block_id = ?")
      .get(blockId);
    return row?.text;
  };
}

function checkDeclaration(declaration, constants, textOf) {
  const [, name, value, printed, constant] = declaration;
  const blockId = constants.get(constant);
  if (blockId === undefined) return `${name}: ${constant} is not a source id`;
  const text = textOf(blockId);
  if (text === undefined) return `${name}: ${blockId} is in no database`;
  if (!prints(text, printed)) return `${name}: ${blockId} does not print "${printed}"`;
  if (!numbersIn(printed).includes(Number(value))) {
    return `${name}: the value ${value} is not in the quoted text "${printed}"`;
  }
  return undefined;
}

/* Numbers other than 0 and 1 that no declaration covers. Strings and declarations are blanked first. */
function looseNumbers(code) {
  const blank = (match) => match.replace(/[^\n]/g, " ");
  const rest = code.replace(DECLARATION, blank).replace(/"(?:\\.|[^"\\])*"/g, blank);
  return [...rest.matchAll(/(?<![\w'])\d[\d_]*\b/g)]
    .filter(([digits]) => !["0", "1"].includes(digits))
    .map((match) => ({ digits: match[0], line: lineAt(rest, match.index) }));
}

function checkModule(file, constants, textOf) {
  const code = stripComments(readFileSync(file, "utf8"));
  const total = code.match(/StatuteNumber\(/g)?.length ?? 0;
  if (total === 0) return { converted: false, count: 0, violations: [] };
  const declarations = [...code.matchAll(DECLARATION)];
  const name = basename(file);
  const violations = declarations.flatMap((declaration) => {
    const problem = checkDeclaration(declaration, constants, textOf);
    return problem ? [`${name}:${lineAt(code, declaration.index)}: ${problem}`] : [];
  });
  if (declarations.length !== total) {
    violations.push(
      `${name}: ${total - declarations.length} StatuteNumber(s) not in the checked form`,
    );
  }
  for (const { digits, line } of looseNumbers(code)) {
    violations.push(`${name}:${line}: the number ${digits} cites no text`);
  }
  return { converted: true, count: declarations.length, violations };
}

const textOf = openTexts();
const results = (scope === "all" ? ["irs", "ca"] : [scope]).flatMap((jurisdiction) => {
  const files = listJurisdictionModuleFiles(jurisdiction);
  if (files.length === 0) return [];
  const constants = readConstants(jurisdiction);
  return files.map((file) => checkModule(file, constants, textOf));
});

const violations = results.flatMap((result) => result.violations);
const converted = results.filter((result) => result.converted);
const count = converted.reduce((sum, result) => sum + result.count, 0);

if (violations.length > 0) {
  console.error(`Number check FAILED with ${violations.length} violation(s):`);
  for (const violation of violations) console.error(`  - ${violation}`);
  process.exit(1);
}
console.log(
  `Number check PASSED (${count} numbers match their text; ${converted.length} of ${results.length} modules converted, scope=${scope})`,
);
