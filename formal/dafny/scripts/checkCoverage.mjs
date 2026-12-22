/*
 * Exhaustive statutory subdivision coverage checker for compiled Dafny
 * jurisdiction bundles (`generated/IrsChecker.js` and `generated/CaChecker.js`).
 *
 * For each present jurisdiction (`irs/`, `ca/`):
 *  1. Loads `<scope>/section-blocks.json` (fails if missing when jurisdiction modules exist).
 *  2. Evaluates `AllModuleCoverage()` from the compiled standalone JS bundle.
 *  3. Verifies every `clauseName` in `clauseCitations` is an actual `Clause_*`
 *     reachable from `Check_*` (using `checkWiring.mjs`).
 *  4. Verifies every statutory subdivision (`block_id`) in every `coveredSections`
 *     entry is EITHER cited by a reachable `Clause_*` OR explicitly listed in
 *     `outOfScope` with a non-trivial justification (`reason.trim().length >= 15`).
 *
 * Usage:
 *   node formal/dafny/scripts/checkCoverage.mjs [--scope=all|irs|ca]
 */

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { getReachableClausesByModule, listJurisdictionModuleFiles } from "./checkWiring.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dafnyRoot = resolve(__dirname, "..");
const worktreeRoot = resolve(__dirname, "../../..");
const formalReq = createRequire(resolve(worktreeRoot, "formal/package.json"));

const MIN_OUT_OF_SCOPE_REASON_LEN = 15;

const JURISDICTIONS = [
  {
    scope: "irs",
    moduleName: "IrsChecker",
    bundlePath: join(dafnyRoot, "generated/IrsChecker.js"),
  },
  { scope: "ca", moduleName: "CaChecker", bundlePath: join(dafnyRoot, "generated/CaChecker.js") },
];

const scopeArg = process.argv.find((arg) => arg.startsWith("--scope="))?.split("=")[1] ?? "all";
if (!["all", "irs", "ca"].includes(scopeArg)) {
  console.error(`Unknown --scope=${scopeArg} (expected all, irs, or ca)`);
  process.exit(1);
}

const dafnyStr = (value) => value.toVerbatimString(false);

function dafnySeqToArray(seq) {
  const arr = [];
  for (let i = 0; i < seq.length; i++) arr.push(seq[i]);
  return arr;
}

function isJurisdictionPresent(scope) {
  return (
    listJurisdictionModuleFiles(scope).length > 0 ||
    existsSync(join(dafnyRoot, scope, "sources.manifest.json")) ||
    existsSync(join(dafnyRoot, scope, "section-blocks.json"))
  );
}

const activeJurisdictions = JURISDICTIONS.filter(
  (candidate) =>
    (scopeArg === "all" || candidate.scope === scopeArg) && isJurisdictionPresent(candidate.scope),
);

if (activeJurisdictions.length === 0) {
  console.log(
    `Coverage check PASSED (no jurisdiction modules or manifests found for scope=${scopeArg}; infra-only branch)`,
  );
  process.exit(0);
}

const violations = [];

for (const jurisdiction of activeJurisdictions) {
  const sectionBlocksPath = join(dafnyRoot, jurisdiction.scope, "section-blocks.json");
  if (!existsSync(sectionBlocksPath)) {
    violations.push(
      `[${jurisdiction.scope}] Missing ${relative(dafnyRoot, sectionBlocksPath)} — run \`npm --prefix formal run dafny:source-ids\``,
    );
    continue;
  }
  if (!existsSync(jurisdiction.bundlePath)) {
    violations.push(
      `[${jurisdiction.scope}] Missing compiled bundle ${relative(dafnyRoot, jurisdiction.bundlePath)} — run \`npm --prefix formal run dafny:verify\``,
    );
    continue;
  }

  const sectionBlocksJson = JSON.parse(readFileSync(sectionBlocksPath, "utf8"));
  const sectionsMap = sectionBlocksJson.sections ?? {};

  const code = readFileSync(jurisdiction.bundlePath, "utf8");
  const mods = vm.runInNewContext(`${code}\n;({ ${jurisdiction.moduleName} })`, {
    require: formalReq,
    console,
    process,
    Buffer,
  });

  const entryDefault = mods[jurisdiction.moduleName]?.__default;
  if (!entryDefault || typeof entryDefault.AllModuleCoverage !== "function") {
    violations.push(
      `[${jurisdiction.scope}] ${jurisdiction.moduleName}.AllModuleCoverage() is not exported in ${relative(dafnyRoot, jurisdiction.bundlePath)}`,
    );
    continue;
  }

  const reachableByModule = getReachableClausesByModule(jurisdiction.scope);
  const rawCoverage = dafnySeqToArray(entryDefault.AllModuleCoverage());

  let totalCoveredSections = 0;
  let totalBlocks = 0;
  let totalCited = 0;
  let totalScopedOut = 0;
  let totalOmitted = 0;

  for (const mc of rawCoverage) {
    const modName = dafnyStr(mc.dtor_moduleName);
    const coveredSections = dafnySeqToArray(mc.dtor_coveredSections).map(dafnyStr);
    const clauseCitations = dafnySeqToArray(mc.dtor_clauseCitations).map((cc) => ({
      clauseName: dafnyStr(cc.dtor_clauseName),
      sources: dafnySeqToArray(cc.dtor_sources).map(dafnyStr),
    }));
    const outOfScope = dafnySeqToArray(mc.dtor_outOfScope).map((oos) => ({
      blockId: dafnyStr(oos.dtor_blockId),
      reason: dafnyStr(oos.dtor_reason),
    }));

    const reachableClauses = reachableByModule.get(modName);
    if (!reachableClauses) {
      violations.push(
        `[${jurisdiction.scope}] ${modName}: module declared in AllModuleCoverage() not found in ${jurisdiction.scope}/*.dfy`,
      );
    }

    const citedBlocks = new Set();
    for (const cc of clauseCitations) {
      if (reachableClauses && !reachableClauses.has(cc.clauseName)) {
        violations.push(
          `[${jurisdiction.scope}] ${modName}: ClauseCitation("${cc.clauseName}") is not a Clause_* reachable from Check_*`,
        );
        continue;
      }
      for (const src of cc.sources) citedBlocks.add(src);
    }

    const validOutOfScope = new Map();
    for (const oos of outOfScope) {
      const trimmed = oos.reason.trim();
      if (trimmed.length < MIN_OUT_OF_SCOPE_REASON_LEN) {
        violations.push(
          `[${jurisdiction.scope}] ${modName}: OutOfScopeBlock("${oos.blockId}") has trivial reason (${trimmed.length} < ${MIN_OUT_OF_SCOPE_REASON_LEN} chars): ${JSON.stringify(oos.reason)}`,
        );
      } else {
        validOutOfScope.set(oos.blockId, trimmed);
      }
    }

    for (const sectionId of coveredSections) {
      const expectedBlocks = sectionsMap[sectionId];
      if (!Array.isArray(expectedBlocks) || expectedBlocks.length === 0) {
        violations.push(
          `[${jurisdiction.scope}] ${modName}: covered section "${sectionId}" is not present in ${jurisdiction.scope}/section-blocks.json`,
        );
        continue;
      }
      totalCoveredSections += 1;
      for (const blockId of expectedBlocks) {
        totalBlocks += 1;
        if (citedBlocks.has(blockId)) {
          totalCited += 1;
        } else if (validOutOfScope.has(blockId)) {
          totalScopedOut += 1;
        } else {
          totalOmitted += 1;
          violations.push(
            `[${jurisdiction.scope}] ${modName}: silently omitted subdivision "${blockId}" in section "${sectionId}" (neither cited by a reachable Clause_* nor listed in outOfScope with >= ${MIN_OUT_OF_SCOPE_REASON_LEN}-char reason)`,
          );
        }
      }
    }
  }

  console.log(
    `Coverage [${jurisdiction.scope}]: ${rawCoverage.length} modules, ${totalCoveredSections} covered sections, ${totalBlocks} subdivisions (${totalCited} cited, ${totalScopedOut} explicitly scoped out, ${totalOmitted} silently omitted)`,
  );
}

if (violations.length > 0) {
  console.error(`\nCoverage check FAILED with ${violations.length} violation(s):`);
  for (const violation of violations) {
    console.error(`  - ${violation}`);
  }
  process.exit(1);
}

console.log(`Coverage check PASSED (0 violations, scope=${scopeArg})`);
