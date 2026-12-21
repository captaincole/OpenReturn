/*
 * Escape-hatch audit + Wiring audit + Parallel SHA-256-cached Z3 verification +
 * Standalone JS compile.
 *
 * Supports independent jurisdiction scopes (`irs/` and `ca/`) as well as infra-only
 * (`shared/TaxCore.dfy`) so each PR verifies standalone:
 *  - Audits every `.dfy` file for forbidden escape hatches (`assume`, `{:verify false}`,
 *    `{:axiom}`, `{:extern}`, `expect`, `real`).
 *  - Runs `checkWiring.mjs` to enforce clause reachability, `Facts` field usage,
 *    `RuleChoice`/`RuleOverride` wiring, `ClauseCitations()` validity, and zero raw block-ID literals.
 *  - Verifies every `.dfy` file in parallel across up to 8 workers.
 *  - Caches per-file Z3 pass keyed by SHA-256(TaxCore.dfy + jurisdiction *SourceIds.dfy + file)
 *    in `.dafny-cache/`.
 *  - Compiles `irs/IrsChecker.dfy` -> `generated/IrsChecker.js` and/or
 *    `ca/CaChecker.dfy` -> `generated/CaChecker.js` whenever present.
 *
 * Flags:
 *  - `--no-cache`      Force a full cold Z3 verification of every file.
 *  - `--skip-wiring`   Skip the static `checkWiring.mjs` audit.
 *  - `--scope=irs`     Verify & compile only `shared/` + `irs/`.
 *  - `--scope=ca`      Verify & compile only `shared/` + `ca/`.
 */

import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const dafnyRoot = join(__dirname, "..");
const dafnyBin = process.env.DAFNY_BIN || "/opt/homebrew/bin/dafny";
const noCache = process.argv.includes("--no-cache");
const skipWiring = process.argv.includes("--skip-wiring");
const scopeArg = process.argv.find((arg) => arg.startsWith("--scope="))?.split("=")[1] ?? "all";
const workers = Math.max(1, Math.min(8, cpus().length));

if (!["all", "irs", "ca"].includes(scopeArg)) {
  console.error(`Unknown --scope=${scopeArg} (expected all, irs, or ca)`);
  process.exit(1);
}

const ENTRYPOINTS = [
  { scope: "irs", name: "IrsChecker", file: join(dafnyRoot, "irs/IrsChecker.dfy") },
  { scope: "ca", name: "CaChecker", file: join(dafnyRoot, "ca/CaChecker.dfy") },
];

function listDfyFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (
      entry.isDirectory() &&
      !["generated", "packets", ".dafny-cache", "sweeps"].includes(entry.name)
    ) {
      out.push(...listDfyFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".dfy")) {
      out.push(full);
    }
  }
  return out.sort();
}

const scanDirs = [join(dafnyRoot, "shared")];
if (scopeArg === "all" || scopeArg === "irs") scanDirs.push(join(dafnyRoot, "irs"));
if (scopeArg === "all" || scopeArg === "ca") scanDirs.push(join(dafnyRoot, "ca"));

const dfyFiles = scanDirs.flatMap((dir) => listDfyFiles(dir)).sort();

const forbidden = [
  { name: "assume", re: /\bassume\b/ },
  { name: "{:verify false}", re: /\{:verify\s+false\}/ },
  { name: "{:axiom}", re: /\{:axiom\b/ },
  { name: "{:extern}", re: /\{:extern\b/ },
  { name: "expect", re: /\bexpect\b/ },
  { name: "real type", re: /:\s*real\b/ },
];

let totalLoc = 0;
const auditErrors = [];
const fileContents = new Map();

for (const file of dfyFiles) {
  const src = readFileSync(file, "utf8");
  fileContents.set(file, src);
  const lines = src.split("\n");
  totalLoc += lines.length;
  // Strip multi-line /* ... */ comments while preserving line count
  const noBlockComments = src.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, " "),
  );
  const cleanLines = noBlockComments.split("\n");
  cleanLines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, "").replace(/"(?:\\.|[^"\\])*"/g, '""');
    for (const rule of forbidden) {
      if (rule.re.test(code)) {
        auditErrors.push(
          `${relative(dafnyRoot, file)}:${i + 1}: forbidden ${rule.name}: ${lines[i].trim()}`,
        );
      }
    }
  });
}

if (auditErrors.length > 0) {
  console.error("Escape-hatch audit FAILED:\n" + auditErrors.join("\n"));
  process.exit(1);
}
console.log(
  `Escape-hatch audit PASSED (${dfyFiles.length} .dfy files, ${totalLoc} LOC, 0 escape hatches, scope=${scopeArg})`,
);

// 1b. Static wiring, dead-code, field-usage, conflict-wiring & citation-literal audit
if (!skipWiring) {
  try {
    execFileSync(process.execPath, [join(__dirname, "checkWiring.mjs"), `--scope=${scopeArg}`], {
      stdio: "inherit",
    });
  } catch {
    process.exit(1);
  }
}

// 2. Parallel per-file Z3 verification with SHA-256 cache
const cacheDir = join(dafnyRoot, ".dafny-cache");
mkdirSync(cacheDir, { recursive: true });
const cachePath = join(cacheDir, "verified.json");
const cache = !noCache && existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};

const taxCoreSrc = fileContents.get(join(dafnyRoot, "shared/TaxCore.dfy")) ?? "";
const irsSourceIdsFile = join(dafnyRoot, "irs/IrsSourceIds.dfy");
const caSourceIdsFile = join(dafnyRoot, "ca/CaSourceIds.dfy");
const irsSourceIdsSrc = fileContents.get(irsSourceIdsFile) ?? "";
const caSourceIdsSrc = fileContents.get(caSourceIdsFile) ?? "";
const entrypointFiles = new Set(ENTRYPOINTS.map((entry) => entry.file));

function fileHash(file) {
  const hash = createHash("sha256");
  hash.update("dafny-4.11:");
  hash.update(taxCoreSrc);
  hash.update("\0");
  const rel = relative(dafnyRoot, file);
  if (rel.startsWith("irs/") && irsSourceIdsSrc && file !== irsSourceIdsFile) {
    hash.update(irsSourceIdsSrc);
    hash.update("\0");
  } else if (rel.startsWith("ca/") && caSourceIdsSrc && file !== caSourceIdsFile) {
    hash.update(caSourceIdsSrc);
    hash.update("\0");
  }
  hash.update(fileContents.get(file) ?? "");
  return hash.digest("hex");
}

const toVerify = dfyFiles.filter((file) => !entrypointFiles.has(file));
let verifiedGoals = 0;
let cachedFiles = 0;
let freshFiles = 0;
const failures = [];

const t0 = performance.now();
let idx = 0;

async function worker() {
  while (true) {
    const i = idx++;
    if (i >= toVerify.length) return;
    const file = toVerify[i];
    const rel = relative(dafnyRoot, file);
    const hash = fileHash(file);
    if (cache[rel]?.hash === hash) {
      verifiedGoals += cache[rel].goals;
      cachedFiles += 1;
      continue;
    }
    try {
      const { stdout } = await execFileAsync(
        dafnyBin,
        ["verify", "--verification-time-limit:60", file],
        {
          encoding: "utf8",
          maxBuffer: 10 * 1024 * 1024,
        },
      );
      const summary = stdout.match(/(\d+)\s+verified,\s+0\s+errors/);
      const goals = summary ? Number(summary[1]) : 0;
      cache[rel] = { hash, goals };
      verifiedGoals += goals;
      freshFiles += 1;
    } catch (err) {
      failures.push({ rel, out: (err.stdout || "") + (err.stderr || err.message) });
    }
  }
}

await Promise.all(Array.from({ length: workers }, () => worker()));
const verifyMs = Math.round(performance.now() - t0);

if (failures.length > 0) {
  console.error(`\nZ3 verification FAILED on ${failures.length} file(s):`);
  for (const failure of failures) {
    console.error(`\n--- ${failure.rel} ---\n${failure.out.trim()}`);
  }
  process.exit(1);
}

writeFileSync(cachePath, JSON.stringify(cache, null, 2));
console.log(
  `Z3 verify (${verifyMs} ms, ${workers} workers): ${verifiedGoals} verified, 0 errors (${freshFiles} fresh, ${cachedFiles} cached)`,
);

// 3. Compile standalone JS bundles for each present jurisdiction entrypoint
const outDir = join(dafnyRoot, "generated");
mkdirSync(outDir, { recursive: true });

for (const ep of ENTRYPOINTS) {
  if (scopeArg !== "all" && ep.scope !== scopeArg) continue;
  if (!existsSync(ep.file)) continue;
  const outPrefix = join(outDir, ep.name);
  const t1 = performance.now();
  execFileSync(
    dafnyBin,
    ["translate", "js", "--no-verify", "--include-runtime", `--output=${outPrefix}`, ep.file],
    { encoding: "utf8" },
  );
  const compileMs = Math.round(performance.now() - t1);
  const jsPath = `${outPrefix}.js`;
  const jsSize = statSync(jsPath).size;
  console.log(
    `JS compile [${ep.scope}] (${compileMs} ms): ${jsPath} (${(jsSize / 1024).toFixed(1)} KB)`,
  );
}
