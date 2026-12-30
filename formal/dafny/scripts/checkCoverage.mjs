/*
 * Exhaustive statutory subdivision coverage checker for compiled per-statute
 * Dafny JS bundles (`generated/<scope>/<id>.js`).
 *
 * For each registered statute in `<scope>/statutes.json`:
 *  1. Loads `<scope>/<id>/section-blocks.json`.
 *  2. Evaluates `Coverage()` from `generated/<scope>/<id>.js`.
 *  3. Verifies every `clauseName` in `clauseCitations` is an actual `Clause_*`
 *     reachable from `Check_*` (using `checkWiring.mjs`).
 *  4. Verifies every statutory subdivision (`block_id`) in every `coveredSections`
 *     entry is EITHER cited by a reachable `Clause_*` OR explicitly listed in
 *     `outOfScope` with a non-trivial justification (`reason.trim().length >= 15`).
 *
 * Usage:
 *   node formal/dafny/scripts/checkCoverage.mjs [--scope=all|irs|ca] [--statute=<id>]
 */

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getReachableClausesByModule } from "./checkWiring.mjs";
import { listStatutes, loadStatuteBundle, parseScopeAndStatute } from "./statutes.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dafnyRoot = resolve(__dirname, "..");
const worktreeRoot = resolve(__dirname, "../../..");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const MIN_OUT_OF_SCOPE_REASON_LEN = 15;
const { scope: scopeArg, statute: statuteArg } = parseScopeAndStatute(process.argv);

const dafnyStr = (value) => value.toVerbatimString(false);

function dafnySeqToArray(seq) {
  const arr = [];
  for (let i = 0; i < seq.length; i++) arr.push(seq[i]);
  return arr;
}

const statutes = listStatutes(scopeArg, statuteArg, dafnyRoot);
if (statutes.length === 0) {
  console.log(
    `Coverage check PASSED (no registered statutes found for scope=${scopeArg}; infra-only branch)`,
  );
  process.exit(0);
}

const reachableByModule = getReachableClausesByModule(scopeArg, statuteArg);
const violations = [];
let totalCoveredSections = 0;
let totalBlocks = 0;
let totalCited = 0;
let totalScopedOut = 0;
let totalOmitted = 0;

for (const statute of statutes) {
  const tag = `${statute.jurisdiction}/${statute.id}`;
  if (!existsSync(statute.sectionBlocksFile)) {
    violations.push(
      `[${tag}] Missing ${relative(dafnyRoot, statute.sectionBlocksFile)} — run \`npm --prefix formal run dafny:source-ids\``,
    );
    continue;
  }
  if (!existsSync(statute.bundleFile)) {
    violations.push(
      `[${tag}] Missing compiled bundle ${relative(dafnyRoot, statute.bundleFile)} — run \`npm --prefix formal run dafny:verify\``,
    );
    continue;
  }

  const sectionsMap = JSON.parse(readFileSync(statute.sectionBlocksFile, "utf8")).sections ?? {};
  const { defaults } = loadStatuteBundle(statute, formalReq);
  if (!defaults || typeof defaults.Coverage !== "function") {
    violations.push(
      `[${tag}] ${statute.moduleName}.Coverage() is not exported in ${relative(dafnyRoot, statute.bundleFile)}`,
    );
    continue;
  }

  const mc = defaults.Coverage();
  const modName = dafnyStr(mc.dtor_moduleName);
  const coveredSections = dafnySeqToArray(mc.dtor_coveredSections).map(dafnyStr);
  const clauseCitations = dafnySeqToArray(mc.dtor_clauseCitations).map((citation) => ({
    clauseName: dafnyStr(citation.dtor_clauseName),
    sources: dafnySeqToArray(citation.dtor_sources).map(dafnyStr),
  }));
  const outOfScope = dafnySeqToArray(mc.dtor_outOfScope).map((entry) => ({
    blockId: dafnyStr(entry.dtor_blockId),
    reason: dafnyStr(entry.dtor_reason),
  }));

  const reachableClauses = reachableByModule.get(modName);
  if (!reachableClauses) {
    violations.push(
      `[${tag}] ${modName}: Coverage().moduleName does not match module in ${relative(dafnyRoot, statute.dfyFile)}`,
    );
  }

  const citedBlocks = new Set();
  for (const citation of clauseCitations) {
    if (reachableClauses && !reachableClauses.has(citation.clauseName)) {
      violations.push(
        `[${tag}] ${modName}: ClauseCitation("${citation.clauseName}") is not a Clause_* reachable from Check_*`,
      );
      continue;
    }
    for (const src of citation.sources) citedBlocks.add(src);
  }

  const validOutOfScope = new Map();
  for (const entry of outOfScope) {
    const trimmed = entry.reason.trim();
    if (trimmed.length < MIN_OUT_OF_SCOPE_REASON_LEN) {
      violations.push(
        `[${tag}] ${modName}: OutOfScopeBlock("${entry.blockId}") has trivial reason (${trimmed.length} < ${MIN_OUT_OF_SCOPE_REASON_LEN} chars): ${JSON.stringify(entry.reason)}`,
      );
    } else {
      validOutOfScope.set(entry.blockId, trimmed);
    }
  }

  let modBlocks = 0;
  let modCited = 0;
  let modOos = 0;
  let modOmitted = 0;
  for (const sectionId of coveredSections) {
    const expectedBlocks = sectionsMap[sectionId];
    if (!Array.isArray(expectedBlocks) || expectedBlocks.length === 0) {
      violations.push(
        `[${tag}] ${modName}: covered section "${sectionId}" is not present in ${relative(dafnyRoot, statute.sectionBlocksFile)}`,
      );
      continue;
    }
    totalCoveredSections += 1;
    for (const blockId of expectedBlocks) {
      totalBlocks += 1;
      modBlocks += 1;
      if (citedBlocks.has(blockId)) {
        totalCited += 1;
        modCited += 1;
      } else if (validOutOfScope.has(blockId)) {
        totalScopedOut += 1;
        modOos += 1;
      } else {
        totalOmitted += 1;
        modOmitted += 1;
        violations.push(
          `[${tag}] ${modName}: silently omitted subdivision "${blockId}" in section "${sectionId}" (neither cited by a reachable Clause_* nor listed in outOfScope with >= ${MIN_OUT_OF_SCOPE_REASON_LEN}-char reason)`,
        );
      }
    }
  }

  console.log(
    `Coverage [${tag}]: ${coveredSections.length} section(s), ${modBlocks} subdivisions (${modCited} cited, ${modOos} out of scope, ${modOmitted} omitted)`,
  );
}

console.log(
  `Coverage total: ${statutes.length} modules, ${totalCoveredSections} covered sections, ${totalBlocks} subdivisions (${totalCited} cited, ${totalScopedOut} explicitly scoped out, ${totalOmitted} silently omitted)`,
);

if (violations.length > 0) {
  console.error(`\nCoverage check FAILED with ${violations.length} violation(s):`);
  for (const violation of violations) console.error(`  - ${violation}`);
  process.exit(1);
}

console.log(`Coverage check PASSED (0 violations, scope=${scopeArg})`);
