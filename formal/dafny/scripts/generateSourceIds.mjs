/*
 * Deterministic generator for compiled Dafny source-ID constants and statutory
 * subdivision manifests (`SourceIds.dfy` + `section-blocks.json` inside each
 * registered statute folder in `<scope>/statutes.json`).
 *
 * Reads verbatim block IDs directly from Canon's read-only SQLite databases
 * (`canon/.data/law/<lawDb>` and `canon/.data/corpus.db`) using Node's built-in
 * `node:sqlite` (`DatabaseSync`, zero external dependencies) and stamps the exact
 * release versions and SHA-256 digests from `canon/seed/{corpus,law}.manifest.json`.
 *
 * Usage:
 *   node formal/dafny/scripts/generateSourceIds.mjs [--scope=all|irs|ca] [--statute=<id>] [--check]
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import { listStatutes, parseScopeAndStatute } from "./statutes.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dafnyRoot = resolve(__dirname, "..");
const worktreeRoot = resolve(__dirname, "../../..");

function sanitizeIdent(text) {
  return text.replace(/[^A-Za-z0-9]/g, "_");
}

export function blockIdToConstName(blockId) {
  const parts = blockId.split("::");
  let name;
  if (parts[0].startsWith("usc-26-") && parts[1] === "sec" && parts.length >= 4) {
    name = `USC_${sanitizeIdent(parts[2])}__${parts.slice(3).map(sanitizeIdent).join("__")}`;
  } else if (parts[0].startsWith("cfr-26-") && parts[1] === "sec" && parts.length >= 4) {
    name = `CFR_${sanitizeIdent(parts[2])}__${parts.slice(3).map(sanitizeIdent).join("__")}`;
  } else if (parts[0].startsWith("ca-rtc-") && parts[1] === "sec" && parts.length >= 4) {
    name = `CA_RTC_${sanitizeIdent(parts[2])}__${parts.slice(3).map(sanitizeIdent).join("__")}`;
  } else if (parts[1] === "sec" && parts.length >= 4) {
    name = `CORPUS_${sanitizeIdent(parts[0])}__${parts.slice(2).map(sanitizeIdent).join("__")}`;
  } else {
    name = `CORPUS_${parts.map(sanitizeIdent).join("__")}`;
  }
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    throw new Error(`Invalid Dafny identifier "${name}" derived from block_id "${blockId}"`);
  }
  return name;
}

export function sectionIdToConstName(sectionId) {
  const parts = sectionId.split("::");
  let name;
  if (parts[0].startsWith("usc-26-") && parts[1] === "sec" && parts.length === 3) {
    name = `SEC_USC_${sanitizeIdent(parts[2])}`;
  } else if (parts[0].startsWith("cfr-26-") && parts[1] === "sec" && parts.length === 3) {
    name = `SEC_CFR_${sanitizeIdent(parts[2])}`;
  } else if (parts[0].startsWith("ca-rtc-") && parts[1] === "sec" && parts.length === 3) {
    name = `SEC_CA_RTC_${sanitizeIdent(parts[2])}`;
  } else if (parts[1] === "sec" && parts.length === 3) {
    name = `SEC_CORPUS_${sanitizeIdent(parts[0])}__${sanitizeIdent(parts[2])}`;
  } else {
    name = `SEC_${parts.map(sanitizeIdent).join("__")}`;
  }
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    throw new Error(
      `Invalid Dafny section identifier "${name}" derived from section_id "${sectionId}"`,
    );
  }
  return name;
}

function escapeLike(text) {
  return text.replace(/[\\%_]/g, "\\$&");
}

export function resolveMainRepoRoot() {
  try {
    const commonDir = execFileSync("git", ["-C", worktreeRoot, "rev-parse", "--git-common-dir"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (commonDir) {
      const absCommon = resolve(worktreeRoot, commonDir);
      return dirname(absCommon);
    }
  } catch {
    // Fallback below if git is unavailable
  }
  if (worktreeRoot.includes(`${join(".claude", "worktrees")}`)) {
    return resolve(worktreeRoot, "../../..");
  }
  return worktreeRoot;
}

export function resolveRepoFile(relPath, mainRepoRoot) {
  const inWorktree = join(worktreeRoot, relPath);
  if (existsSync(inWorktree)) return inWorktree;
  const inMain = join(mainRepoRoot, relPath);
  if (existsSync(inMain)) return inMain;
  throw new Error(`Required file not found: checked ${inWorktree} and ${inMain}`);
}

function findLawManifestEntry(lawManifest, lawDb) {
  const files = Array.isArray(lawManifest.files) ? lawManifest.files : [];
  const entry = files.find((entry) => entry.file === `law-${lawDb}` || entry.file === lawDb);
  if (!entry) {
    throw new Error(
      `Could not find law.manifest.json entry for lawDb="${lawDb}" (available: ${files.map((entry) => entry.file).join(", ")})`,
    );
  }
  return entry;
}

function summarizeDiff(expected, actual) {
  const expLines = expected.split("\n");
  const actLines = actual.split("\n");
  const diffs = [];
  const max = Math.max(expLines.length, actLines.length);
  for (let i = 0; i < max; i++) {
    if (expLines[i] !== actLines[i]) {
      diffs.push(
        `  line ${i + 1}:\n    expected: ${expLines[i] ?? "<EOF>"}\n    actual:   ${actLines[i] ?? "<EOF>"}`,
      );
      if (diffs.length >= 5) {
        diffs.push("  ... (additional differences truncated)");
        break;
      }
    }
  }
  return diffs.join("\n");
}

function generateForTarget(target, mainRepoRoot, corpusManifest, lawManifest, checkOnly) {
  const { label, manifestPath, dfyPath, jsonPath, defaultModuleName } = target;
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const moduleName = manifest.moduleName || defaultModuleName;
  const lawDbName = manifest.lawDb;
  const lawDocId = manifest.lawDocId;
  const statuteSections = manifest.statuteSections ?? [];
  const cfrSections = manifest.cfrSections ?? [];
  const corpusSections = manifest.corpusSections ?? [];
  const corpusBlocks = manifest.corpusBlocks ?? [];

  if (!lawDbName || !lawDocId) {
    throw new Error(`${relative(dafnyRoot, manifestPath)}: "lawDb" and "lawDocId" are required.`);
  }

  const lawEntry = findLawManifestEntry(lawManifest, lawDbName);
  const lawDbPath = resolveRepoFile(join("canon/.data/law", lawDbName), mainRepoRoot);
  const needsCorpusDb = corpusSections.length > 0 || corpusBlocks.length > 0;
  const corpusDbPath = needsCorpusDb
    ? resolveRepoFile("canon/.data/corpus.db", mainRepoRoot)
    : null;

  const sectionBlocks = new Map(); // section_id -> sorted unique block_ids
  const sectionConstIds = new Set(); // section_ids to emit SEC_* constants for
  const allBlockIds = new Set();

  const lawDb = new DatabaseSync(lawDbPath, { readOnly: true });
  try {
    const stmtStatute = lawDb.prepare(
      "SELECT block_id FROM ref_blocks WHERE doc_id = ? AND section_id = ? ORDER BY ordinal, block_id",
    );
    for (const sec of statuteSections) {
      const sectionId = `${lawDocId}::sec::${sec}`;
      const rows = stmtStatute.all(lawDocId, sectionId);
      if (rows.length === 0) {
        throw new Error(
          `${relative(dafnyRoot, manifestPath)}: statute section "${sec}" (${sectionId}) matched 0 blocks in ${lawDbName}`,
        );
      }
      const ids = [...new Set(rows.map((row) => row.block_id))].sort();
      sectionBlocks.set(sectionId, ids);
      sectionConstIds.add(sectionId);
      for (const id of ids) allBlockIds.add(id);
    }

    if (cfrSections.length > 0) {
      const stmtCfr = lawDb.prepare(
        "SELECT block_id FROM ref_blocks WHERE doc_id = 'cfr-26-2025' AND block_id LIKE ? ESCAPE '\\' ORDER BY ordinal, block_id",
      );
      for (const sec of cfrSections) {
        const sectionId = `cfr-26-2025::sec::${sec}`;
        const pattern = `${escapeLike(`${sectionId}::`)}%`;
        const rows = stmtCfr.all(pattern);
        if (rows.length === 0) {
          throw new Error(
            `${relative(dafnyRoot, manifestPath)}: CFR section "${sec}" (${sectionId}::%) matched 0 blocks in ${lawDbName}`,
          );
        }
        const ids = [...new Set(rows.map((row) => row.block_id))].sort();
        sectionBlocks.set(sectionId, ids);
        sectionConstIds.add(sectionId);
        for (const id of ids) allBlockIds.add(id);
      }
    }
  } finally {
    lawDb.close();
  }

  if (needsCorpusDb && corpusDbPath) {
    const corpusDb = new DatabaseSync(corpusDbPath, { readOnly: true });
    try {
      const stmtCorpusSec = corpusDb.prepare(
        "SELECT block_id FROM ref_blocks WHERE section_id = ? ORDER BY ordinal, block_id",
      );
      for (const sec of corpusSections) {
        const rows = stmtCorpusSec.all(sec);
        if (rows.length === 0) {
          throw new Error(
            `${relative(dafnyRoot, manifestPath)}: corpus section "${sec}" matched 0 blocks in corpus.db`,
          );
        }
        const ids = [...new Set(rows.map((row) => row.block_id))].sort();
        sectionBlocks.set(sec, ids);
        for (const id of ids) allBlockIds.add(id);
      }

      const stmtCorpusBlock = corpusDb.prepare(
        "SELECT block_id FROM ref_blocks WHERE block_id = ?",
      );
      for (const blockId of corpusBlocks) {
        const row = stmtCorpusBlock.get(blockId);
        if (!row) {
          throw new Error(
            `${relative(dafnyRoot, manifestPath)}: corpus block "${blockId}" does not exist in ref_blocks of corpus.db`,
          );
        }
        allBlockIds.add(blockId);
      }
    } finally {
      corpusDb.close();
    }
  }

  // Build deterministic, collision-free Dafny constants
  const seenNames = new Map(); // constName -> original id
  const sectionConsts = [];
  for (const sectionId of [...sectionConstIds].sort()) {
    const name = sectionIdToConstName(sectionId);
    if (seenNames.has(name) && seenNames.get(name) !== sectionId) {
      throw new Error(
        `Dafny constant collision: "${name}" mapped from both "${seenNames.get(name)}" and "${sectionId}"`,
      );
    }
    seenNames.set(name, sectionId);
    sectionConsts.push([name, sectionId]);
  }

  const blockConsts = [];
  for (const blockId of [...allBlockIds].sort()) {
    const name = blockIdToConstName(blockId);
    if (seenNames.has(name) && seenNames.get(name) !== blockId) {
      throw new Error(
        `Dafny constant collision: "${name}" mapped from both "${seenNames.get(name)}" and "${blockId}"`,
      );
    }
    seenNames.set(name, blockId);
    blockConsts.push([name, blockId]);
  }

  const generatedFrom = {
    corpusVersion: corpusManifest.version,
    corpusSha256: corpusManifest.sha256,
    lawVersion: lawManifest.version,
    lawSha256: lawEntry.sha256,
  };

  const dfyLines = [
    "/*",
    ` * AUTO-GENERATED by formal/dafny/scripts/generateSourceIds.mjs — DO NOT EDIT BY HAND.`,
    " *",
    ` * Source manifest: formal/dafny/${relative(dafnyRoot, manifestPath)}`,
    ` * Corpus release:  ${generatedFrom.corpusVersion} (sha256: ${generatedFrom.corpusSha256})`,
    ` * Law release:     ${generatedFrom.lawVersion} / ${lawEntry.file} (sha256: ${generatedFrom.lawSha256})`,
    ` * Constants:       ${sectionConsts.length} section IDs, ${blockConsts.length} block IDs`,
    " */",
    "",
    `module ${moduleName} {`,
    "  // Covered section identifiers",
    ...sectionConsts.map(([name, val]) => `  const ${name}: string := ${JSON.stringify(val)}`),
    "",
    "  // Verbatim block identifiers",
    ...blockConsts.map(([name, val]) => `  const ${name}: string := ${JSON.stringify(val)}`),
    "}",
    "",
  ];
  const dfyOutput = dfyLines.join("\n");

  const sortedSectionsObj = Object.fromEntries(
    [...sectionBlocks.entries()].sort(([left], [right]) =>
      left < right ? -1 : left > right ? 1 : 0,
    ),
  );
  const jsonOutput =
    JSON.stringify(
      {
        generatedFrom,
        sections: sortedSectionsObj,
      },
      null,
      2,
    ) + "\n";

  if (checkOnly) {
    let stale = false;
    for (const [targetPath, expected] of [
      [dfyPath, dfyOutput],
      [jsonPath, jsonOutput],
    ]) {
      const rel = relative(dafnyRoot, targetPath);
      if (!existsSync(targetPath)) {
        console.error(`STALE (missing): ${rel}`);
        stale = true;
      } else {
        const actual = readFileSync(targetPath, "utf8");
        if (actual !== expected) {
          console.error(`STALE (out of sync): ${rel}\n${summarizeDiff(expected, actual)}`);
          stale = true;
        }
      }
    }
    if (stale)
      return {
        ok: false,
        label,
        sectionCount: sectionConsts.length,
        blockCount: blockConsts.length,
      };
    console.log(
      `Source IDs [${label}] UP TO DATE (${sectionConsts.length} sections, ${blockConsts.length} blocks)`,
    );
    return { ok: true, label, sectionCount: sectionConsts.length, blockCount: blockConsts.length };
  }

  writeFileSync(dfyPath, dfyOutput, "utf8");
  writeFileSync(jsonPath, jsonOutput, "utf8");
  console.log(
    `Generated [${label}]: ${relative(dafnyRoot, dfyPath)} + ${relative(dafnyRoot, jsonPath)} (${sectionConsts.length} sections, ${blockConsts.length} blocks)`,
  );
  return { ok: true, label, sectionCount: sectionConsts.length, blockCount: blockConsts.length };
}

function main() {
  const { scope: scopeArg, statute: statuteArg } = parseScopeAndStatute(process.argv);
  const checkOnly = process.argv.includes("--check");

  const statutes = listStatutes(scopeArg, statuteArg, dafnyRoot);
  const targets = statutes.map((entry) => ({
    label: `${entry.jurisdiction}/${entry.id}`,
    manifestPath: entry.manifestFile,
    dfyPath: entry.sourceIdsFile,
    jsonPath: entry.sectionBlocksFile,
    defaultModuleName: entry.sourceIdsModule,
  }));

  if (targets.length === 0) {
    console.log(
      `Source IDs: no registered statutes found for scope=${scopeArg} (infra-only branch). Nothing to ${checkOnly ? "check" : "generate"}.`,
    );
    process.exit(0);
  }

  const mainRepoRoot = resolveMainRepoRoot();
  const corpusManifest = JSON.parse(
    readFileSync(resolveRepoFile("canon/seed/corpus.manifest.json", mainRepoRoot), "utf8"),
  );
  const lawManifest = JSON.parse(
    readFileSync(resolveRepoFile("canon/seed/law.manifest.json", mainRepoRoot), "utf8"),
  );

  let allOk = true;
  for (const target of targets) {
    if (!existsSync(target.manifestPath)) {
      console.error(`Missing manifest: ${relative(dafnyRoot, target.manifestPath)}`);
      allOk = false;
      continue;
    }
    const res = generateForTarget(target, mainRepoRoot, corpusManifest, lawManifest, checkOnly);
    if (!res.ok) allOk = false;
  }

  if (!allOk) {
    console.error("Source IDs check FAILED. Re-run `npm --prefix formal run dafny:source-ids`.");
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
