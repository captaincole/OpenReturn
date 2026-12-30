/*
 * Prepares each scenario's return once and lets every sweep reuse it.
 *
 * A saved return is named by a fingerprint of all that can change it: the engine's
 * code (also edits that are not committed), the scenario's facts and decisions, and
 * the forms asked for. When one of them changes, the name changes and the engine runs
 * again. All worktrees share the folder `dafny-cache/returns` in the repository's git
 * folder. Set SAVED_RETURNS=off to run the engine every time.
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deserialize, serialize } from "node:v8";
import { gunzipSync, gzipSync } from "node:zlib";

import type { Catalog } from "../../../engine/src/catalog.js";
import catalogMod from "../../../engine/src/catalog.js";
import registryMod from "../../../engine/src/registry.js";
import type { DerivationContext } from "../../../engine/src/types.js";
import typesMod from "../../../engine/src/types.js";
import runScenarioMod from "../../../engine/tests/golden/runScenario.js";
import formPathsMod from "../../../engine/tests/helpers/formPaths.js";
import preparerMod from "../../../engine/tests/helpers/preparer.js";
import type { Scenario } from "../../../engine/tests/types.js";

const engineRun = runScenarioMod as typeof import("../../../engine/tests/golden/runScenario.js");

const { buildCatalogFromFixtures } = catalogMod as typeof import("../../../engine/src/catalog.js");
const { getFormSpec } = registryMod as typeof import("../../../engine/src/registry.js");
const { catalogPath } = formPathsMod as typeof import("../../../engine/tests/helpers/formPaths.js");
const { makeDecisionsView, makeFactsView } =
  typesMod as typeof import("../../../engine/src/types.js");
const { decisionsWithPreparerStyle } =
  preparerMod as typeof import("../../../engine/tests/helpers/preparer.js");

type FilingInfo = NonNullable<DerivationContext["filingInfo"]>;
type EngineResult = Awaited<ReturnType<typeof engineRun.evaluateScenarioForms>>;

/* What is saved: the whole result but the catalog, which is the same for every return. */
type SavedReturn = Omit<EngineResult, "catalog"> & { filingInfo: FilingInfo };

/* What a sweep gets. The context holds functions, so it is built again and not saved. */
export type EvaluatedReturn = SavedReturn & { ctx: DerivationContext; catalog: Catalog };

const ENGINE_PATHS = [
  "engine/src",
  "engine/paths.ts",
  "engine/tests/golden",
  "engine/tests/helpers",
  "package-lock.json",
];
const DAYS_KEPT = 3;
const MS_PER_DAY = 86_400_000;

const git = (...args: string[]): string =>
  execFileSync("git", args, {
    cwd: dirname(fileURLToPath(import.meta.url)),
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });

const repoRoot = git("rev-parse", "--show-toplevel").trim();

/* The committed blobs of the engine, then the content of each file that is changed or new. */
function engineFingerprint(): string {
  const paths = ENGINE_PATHS.map((path) => `:/${path}`);
  const hash = createHash("sha256").update(process.versions.v8);
  hash.update(git("ls-tree", "-r", "HEAD", "--full-tree", "--", ...ENGINE_PATHS));
  const changed = git("status", "--porcelain", "-z", "--no-renames", "-uall", "--", ...paths);
  for (const entry of changed.split("\0").filter(Boolean)) {
    const file = join(repoRoot, entry.slice(3));
    hash.update(entry).update(existsSync(file) ? readFileSync(file) : "deleted");
  }
  return hash.digest("hex").slice(0, 32);
}

/* A fingerprint of an input. Throws on a value that JSON would drop in silence. */
function inputFingerprint(label: string, input: unknown): string {
  const text = JSON.stringify([label, input], (key, value) => {
    const dropped = typeof value === "function" || value instanceof Map || value instanceof Set;
    if (dropped || Number.isNaN(value)) throw new Error(`${label}: cannot save "${key}"`);
    return value === undefined ? "__undefined__" : value;
  });
  return createHash("sha256").update(text).digest("hex");
}

function openFolder(): string {
  const returns = join(
    process.env.DAFNY_CACHE_DIR ||
      join(git("rev-parse", "--path-format=absolute", "--git-common-dir").trim(), "dafny-cache"),
    "returns",
  );
  const folder = join(returns, engineFingerprint());
  mkdirSync(folder, { recursive: true });
  utimesSync(folder, new Date(), new Date());
  for (const name of readdirSync(returns)) {
    const old = join(returns, name);
    const age = Date.now() - (statSync(old, { throwIfNoEntry: false })?.mtimeMs ?? Date.now());
    if (age > DAYS_KEPT * MS_PER_DAY) rmSync(old, { recursive: true, force: true });
  }
  return folder;
}

const isOff = process.env.SAVED_RETURNS === "off";
let folder: string | undefined;

/* The catalog of the forms asked for, as the engine builds it. Read only when a sweep uses it. */
function catalogOf(formIds: readonly string[]): Catalog {
  const paths = formIds.map((formId) => {
    const spec = getFormSpec(formId);
    spec.register?.();
    return catalogPath(spec);
  });
  return buildCatalogFromFixtures(paths.map((path) => JSON.parse(readFileSync(path, "utf8"))));
}

/**
 * What the engine gives for an input: the saved result, or `run`'s, which is then saved.
 * `input` holds all that `run` reads apart from the engine's code. The result holds no functions.
 */
export function savedEngineResult<Result>(
  label: string,
  input: unknown,
  run: () => Result,
): Result {
  if (isOff) return run();
  folder ??= openFolder();
  const file = join(folder, `${inputFingerprint(label, input)}.gz`);
  if (existsSync(file)) return deserialize(gunzipSync(readFileSync(file))) as Result;
  const result = run();
  save(file, result);
  return result;
}

/* Written whole and then renamed, so that another sweep never reads half a file. */
function save(file: string, result: unknown): void {
  const partial = `${file}.${process.pid}`;
  writeFileSync(partial, gzipSync(serialize(result), { level: 1 }));
  renameSync(partial, file);
}

function withContext(
  scenario: Scenario,
  formIds: readonly string[],
  saved: SavedReturn,
): EvaluatedReturn {
  const ctx: DerivationContext = {
    taxYear: scenario.taxYear,
    facts: makeFactsView(scenario.facts),
    decisions: makeDecisionsView(decisionsWithPreparerStyle(scenario)),
    filingInfo: saved.filingInfo,
  };
  let catalog: Catalog | undefined;
  return {
    ...saved,
    ctx,
    get catalog() {
      return (catalog ??= catalogOf(formIds));
    },
  };
}

async function runEngine(scenario: Scenario, formIds: string[]): Promise<SavedReturn> {
  const full = await engineRun.evaluateScenarioForms(scenario, formIds);
  /* The declared type leaves out the context and the filing answers that it returns. */
  const { ctx, catalog, ...result } = full as SavedReturn & { ctx?: unknown; catalog?: unknown };
  void [ctx, catalog];
  return result;
}

/** The engine's return for a scenario: the saved one when nothing that decides it changed. */
export async function evaluateScenarioForms(
  scenario: Scenario,
  formIds: string[] = scenario.forms.map((form) => form.formId),
): Promise<EvaluatedReturn> {
  if (isOff) return withContext(scenario, formIds, await runEngine(scenario, formIds));
  folder ??= openFolder();
  const { taxYear, preparer, facts, decisions } = scenario;
  const input = { taxYear, preparer, facts, decisions, formIds };
  const file = join(folder, `${inputFingerprint("evaluateScenarioForms", input)}.gz`);
  if (existsSync(file)) {
    const saved = deserialize(gunzipSync(readFileSync(file))) as SavedReturn;
    return withContext(scenario, formIds, saved);
  }
  const result = await runEngine(scenario, formIds);
  save(file, result);
  return withContext(scenario, formIds, result);
}
