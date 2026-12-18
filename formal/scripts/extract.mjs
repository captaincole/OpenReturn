/*
 * Extracts pure Lean 4 mirrors (`*.types.lean`) from verified TypeScript rule
 * files in `engine/src/` using LemmaScript (`lsc gen --backend=lean`).
 *
 * Pass `--check` (used in CI) to verify `formal/generated/` is up to date
 * without modifying any tracked files.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const formalDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(formalDir, "..");
const generatedDir = path.join(formalDir, "generated");
const lscBin = path.join(formalDir, "node_modules", ".bin", "lsc");
const checkOnly = process.argv.includes("--check");

/* Explicit manifest of verified engine modules (registered once, manually). */
const VERIFIED_SOURCES = [
  { source: "engine/src/federal/schedule-a/saltCap.ts", name: "saltCap" },
  { source: "engine/src/worksheets/socialSecurityBenefits.ts", name: "socialSecurityBenefits" },
  { source: "engine/src/federal/8959/lines.ts", name: "form8959Lines" },
  { source: "engine/src/federal/schedule-se/core.ts", name: "scheduleSeCore" },
  { source: "engine/src/federal/8960/core.ts", name: "form8960Core" },
  { source: "engine/src/federal/1040/standardDeductionCore.ts", name: "standardDeductionCore" },
  { source: "engine/src/federal/schedule-a/medicalCharityCore.ts", name: "medicalCharityCore" },
  { source: "engine/src/federal/8880/core.ts", name: "form8880Core" },
  { source: "engine/src/federal/schedule-8812/core.ts", name: "schedule8812Core" },
  { source: "engine/src/federal/2441/core.ts", name: "form2441Core" },
  { source: "engine/src/federal/8863/core.ts", name: "form8863Core" },
  { source: "engine/src/data/rateScheduleCore.ts", name: "rateScheduleCore" },
  { source: "engine/src/worksheets/qdcgCore.ts", name: "qdcgCore" },
  { source: "engine/src/federal/6251/core.ts", name: "form6251Core" },
  { source: "engine/src/federal/schedule-1-a/core.ts", name: "schedule1ACore" },
  { source: "engine/src/federal/schedule-1/adjustmentsCore.ts", name: "adjustmentsCore" },
  { source: "engine/src/federal/qbi/core.ts", name: "qbiCore" },
  { source: "engine/src/federal/8962/core.ts", name: "form8962Core" },
  { source: "engine/src/federal/schedule-eic/core.ts", name: "scheduleEicCore" },
];

mkdirSync(generatedDir, { recursive: true });

const stale = [];

for (const { source, name } of VERIFIED_SOURCES) {
  const sourcePath = path.join(repoRoot, source);
  const baseName = path.basename(sourcePath, ".ts");
  const siblingTypes = path.join(path.dirname(sourcePath), `${baseName}.types.lean`);
  const siblingDef = path.join(path.dirname(sourcePath), `${baseName}.def.lean`);
  const targetPath = path.join(generatedDir, `${name}.types.lean`);

  try {
    execFileSync(lscBin, ["gen", "--backend=lean", sourcePath], {
      cwd: formalDir,
      stdio: "pipe",
    });
    const nextContent = readFileSync(siblingTypes, "utf8");
    const prevContent = existsSync(targetPath) ? readFileSync(targetPath, "utf8") : undefined;

    if (checkOnly) {
      if (prevContent !== nextContent) stale.push(path.relative(repoRoot, targetPath));
    } else if (prevContent !== nextContent) {
      writeFileSync(targetPath, nextContent, "utf8");
      console.log(`updated ${path.relative(repoRoot, targetPath)}`);
    } else {
      console.log(`up-to-date ${path.relative(repoRoot, targetPath)}`);
    }
  } finally {
    rmSync(siblingTypes, { force: true });
    rmSync(siblingDef, { force: true });
  }
}

if (checkOnly && stale.length > 0) {
  console.error("Stale generated Lean files (run `npm run formal:extract`):");
  for (const file of stale) console.error(`  - ${file}`);
  process.exit(1);
}

if (checkOnly) {
  console.log(`formal/generated/ is up to date (${VERIFIED_SOURCES.length} module(s)).`);
}
