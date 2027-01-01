/*
 * Escape-hatch audit + Wiring audit + Parallel SHA-256-cached Z3 verification +
 * Per-statute standalone JS compile.
 *
 * Each registered statute lives in its own isolated folder (`<scope>/<id>/`)
 * listed in `<scope>/statutes.json` and compiles independently to
 * `generated/<scope>/<id>.js`. Unlisted work-in-progress folders sit inert.
 *
 * Flags:
 *  - `--no-cache`      Force a full cold Z3 verification of every file.
 *  - `--skip-wiring`   Skip the static `checkWiring.mjs` audit.
 *  - `--scope=irs`     Verify & compile only `shared/` + registered `irs/` statutes.
 *  - `--scope=ca`      Verify & compile only `shared/` + registered `ca/` statutes.
 *  - `--statute=<id>`  Verify & compile only a single registered statute (e.g. `irc-164`).
 */

import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { listStatutes, parseScopeAndStatute } from "./statutes.mjs";

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const dafnyRoot = join(__dirname, "..");
const dafnyBin = process.env.DAFNY_BIN || "/opt/homebrew/bin/dafny";
const noCache = process.argv.includes("--no-cache");
const skipWiring = process.argv.includes("--skip-wiring");
const { scope: scopeArg, statute: statuteArg } = parseScopeAndStatute(process.argv);
const workers = Number(process.env.DAFNY_WORKERS) || Math.min(4, cpus().length);
const SOLVERS_PER_WORKER = 2;

function listDfyFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isFile() && entry.name.endsWith(".dfy")) out.push(full);
  }
  return out.sort();
}

const statutes = listStatutes(scopeArg, statuteArg, dafnyRoot);
const dfyFiles = [
  ...listDfyFiles(join(dafnyRoot, "shared")),
  ...statutes.flatMap((entry) =>
    [entry.sourceIdsFile, entry.dfyFile].filter((file) => existsSync(file)),
  ),
].sort();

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
  const wiringArgs = [join(__dirname, "checkWiring.mjs"), `--scope=${scopeArg}`];
  if (statuteArg) wiringArgs.push(`--statute=${statuteArg}`);
  try {
    execFileSync(process.execPath, wiringArgs, { stdio: "inherit" });
  } catch {
    process.exit(1);
  }
}

/*
 * 2. Parallel per-file Z3 verification. One small file per passed proof, named by its
 * hash, so that worktrees can read and write the record at the same time.
 */
const cacheDir =
  process.env.DAFNY_CACHE_DIR ||
  join(
    execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
      cwd: dafnyRoot,
      encoding: "utf8",
    }).trim(),
    "dafny-cache",
  );
try {
  mkdirSync(cacheDir, { recursive: true });
} catch {
  /* Cache dir may be read-only (e.g. sandboxed runs); verification still runs without writing cache. */
}

/* The source-id constants a module names, each with its value. */
function namedSourceIds(moduleSource, idsSource) {
  if (/import\s+opened\s+\w*SourceIds/.test(moduleSource)) return idsSource;
  const names = new Set([...moduleSource.matchAll(/SourceIds\.(\w+)/g)].map(([, name]) => name));
  const lines = idsSource.split("\n");
  return lines.filter((line) => names.has(line.match(/^\s*const (\w+)/)?.[1])).join("\n");
}

/* What the proof of a file depends on: its text and the text of its includes. */
function proofInputs(file, seen = new Set()) {
  if (seen.has(file)) return [];
  seen.add(file);
  const source = fileContents.get(file) ?? readFileSync(file, "utf8");
  const includes = [...source.matchAll(/^\s*include\s+"([^"]+)"/gm)].map(([, path]) =>
    join(dirname(file), path),
  );
  const included = includes.flatMap((path) =>
    path.endsWith("SourceIds.dfy")
      ? [namedSourceIds(source, readFileSync(path, "utf8"))]
      : proofInputs(path, seen),
  );
  return [source, ...included];
}

function fileHash(file) {
  const hash = createHash("sha256");
  hash.update("dafny-4.11\0");
  for (const input of proofInputs(file)) hash.update(input).update("\0");
  return hash.digest("hex");
}

const toVerify = dfyFiles;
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
    const recordPath = join(cacheDir, `${hash}.json`);
    if (!noCache && existsSync(recordPath)) {
      verifiedGoals += JSON.parse(readFileSync(recordPath, "utf8")).goals;
      cachedFiles += 1;
      continue;
    }
    try {
      const { stdout } = await execFileAsync(
        dafnyBin,
        ["verify", "--verification-time-limit:60", `--cores=${SOLVERS_PER_WORKER}`, file],
        {
          encoding: "utf8",
          maxBuffer: 10 * 1024 * 1024,
        },
      );
      const summary = stdout.match(/(\d+)\s+verified,\s+0\s+errors/);
      const goals = summary ? Number(summary[1]) : 0;
      try {
        writeFileSync(recordPath, JSON.stringify({ file: rel, goals }));
      } catch {
        /* Ignore read-only cache errors; proof already succeeded. */
      }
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

console.log(
  `Z3 verify (${verifyMs} ms, ${workers} workers): ${verifiedGoals} verified, 0 errors (${freshFiles} fresh, ${cachedFiles} cached)`,
);

// 3. Compile standalone JS bundle independently for each registered statute
for (const statute of statutes) {
  if (!existsSync(statute.dfyFile)) {
    console.error(`Missing statute module: ${relative(dafnyRoot, statute.dfyFile)}`);
    process.exit(1);
  }
  mkdirSync(dirname(statute.bundlePrefix), { recursive: true });
  const t1 = performance.now();
  execFileSync(
    dafnyBin,
    [
      "translate",
      "js",
      "--no-verify",
      "--include-runtime",
      `--output=${statute.bundlePrefix}`,
      statute.dfyFile,
    ],
    { encoding: "utf8" },
  );
  const compileMs = Math.round(performance.now() - t1);
  const jsSize = statSync(statute.bundleFile).size;
  console.log(
    `JS compile [${statute.jurisdiction}/${statute.id}] (${compileMs} ms): ${relative(dafnyRoot, statute.bundleFile)} (${(jsSize / 1024).toFixed(1)} KB)`,
  );
}
