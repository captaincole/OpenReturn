/*
 * Explicit per-statute registry loader for Dafny 4.11 return checkers.
 *
 * Each jurisdiction (`irs/`, `ca/`) lists its active statute folders once in
 * `<jurisdiction>/statutes.json`. Unlisted work-in-progress folders on disk stay
 * completely inert. Every verification script derives its files, compiled JS
 * bundles, and manifests from this single list.
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DAFNY_ROOT = resolve(__dirname, "..");

export function dafnyJsModuleName(moduleName) {
  return moduleName.replaceAll("_", "__");
}

export function parseScopeAndStatute(argv) {
  const scope = argv.find((arg) => arg.startsWith("--scope="))?.split("=")[1] ?? "all";
  if (!["all", "irs", "ca"].includes(scope)) {
    console.error(`Unknown --scope=${scope} (expected all, irs, or ca)`);
    process.exit(1);
  }
  const statute = argv.find((arg) => arg.startsWith("--statute="))?.split("=")[1] ?? null;
  return { scope, statute };
}

export function listStatutes(scope = "all", statuteFilter = null, dafnyRoot = DEFAULT_DAFNY_ROOT) {
  const jurisdictions = scope === "all" ? ["irs", "ca"] : [scope];
  const entries = [];
  const seenIds = new Set();
  const seenModules = new Set();

  for (const jurisdiction of jurisdictions) {
    const registryPath = join(dafnyRoot, jurisdiction, "statutes.json");
    if (!existsSync(registryPath)) continue;
    const raw = JSON.parse(readFileSync(registryPath, "utf8"));
    const list = Array.isArray(raw.statutes) ? raw.statutes : [];
    const sourceIdsModule = jurisdiction === "irs" ? "IrsSourceIds" : "CaSourceIds";

    for (const item of list) {
      if (!item.id || !item.module) {
        throw new Error(`${registryPath}: every statute entry requires "id" and "module".`);
      }
      if (seenIds.has(item.id)) {
        throw new Error(`Duplicate statute id "${item.id}" in ${registryPath}`);
      }
      if (seenModules.has(item.module)) {
        throw new Error(`Duplicate statute module "${item.module}" in ${registryPath}`);
      }
      seenIds.add(item.id);
      seenModules.add(item.module);

      if (statuteFilter && item.id !== statuteFilter && item.module !== statuteFilter) continue;

      const dir = join(dafnyRoot, jurisdiction, item.id);
      const bundlePrefix = join(dafnyRoot, "generated", jurisdiction, item.id);
      entries.push({
        jurisdiction,
        id: item.id,
        moduleName: item.module,
        jsModuleName: dafnyJsModuleName(item.module),
        sourceIdsModule,
        dir,
        dfyFile: join(dir, `${item.module}.dfy`),
        manifestFile: join(dir, "sources.manifest.json"),
        sourceIdsFile: join(dir, "SourceIds.dfy"),
        sectionBlocksFile: join(dir, "section-blocks.json"),
        adjudicationsFile: join(dir, "CONFLICT_ADJUDICATIONS.md"),
        sweepFile: join(dir, "sweep.ts"),
        bundlePrefix,
        bundleFile: `${bundlePrefix}.js`,
      });
    }
  }

  if (statuteFilter && entries.length === 0) {
    console.error(`Unknown --statute=${statuteFilter} (not registered in statutes.json)`);
    process.exit(1);
  }

  return entries;
}

export function loadStatuteBundle(statute, formalReq) {
  const code = readFileSync(statute.bundleFile, "utf8");
  const mods = vm.runInNewContext(`${code}\n;({ BigNumber, TaxCore, ${statute.jsModuleName} })`, {
    require: formalReq,
    console,
    process,
    Buffer,
  });
  const mod = mods[statute.jsModuleName];
  return {
    BigNumber: mods.BigNumber,
    TaxCore: mods.TaxCore,
    module: mod,
    defaults: mod?.__default,
  };
}
