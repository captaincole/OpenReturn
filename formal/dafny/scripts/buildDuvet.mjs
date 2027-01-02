/*
 * Builds OpenReturn's native Duvet-style statute traceability artifacts from compiled
 * per-statute Dafny JS bundles (`generated/<scope>/<id>.js`), StatuteNumber quotes,
 * per-statute conflict ledgers, and Canon's read-only law/corpus databases.
 *
 * Outputs:
 *  1. `desktop/src/data/statute-coverage.json` — compact per-section & per-block
 *     coverage, Dafny clause source, StatuteNumber quotes, RuleChoice conflicts, and
 *     out-of-scope justifications for the Desktop Reference Library & LawReader.
 *  2. `formal/dafny/generated/duvet-report.html` — standalone offline interactive HTML
 *     Statute Verification Workbench pairing verbatim enacted law text with Dafny clauses.
 *
 * Usage:
 *   node formal/dafny/scripts/buildDuvet.mjs
 *   node formal/dafny/scripts/buildDuvet.mjs --scope=irs
 *   node formal/dafny/scripts/buildDuvet.mjs --statute=irc-164
 *   node formal/dafny/scripts/buildDuvet.mjs --dafny-root=/path/to/worktree/formal/dafny
 *   node formal/dafny/scripts/buildDuvet.mjs --check
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { stripComments } from "./checkWiring.mjs";
import { renderDuvetHtml } from "./duvetHtml.mjs";
import { resolveMainRepoRoot, resolveRepoFile } from "./generateSourceIds.mjs";
import { listStatutes, loadStatuteBundle, parseScopeAndStatute } from "./statutes.mjs";

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const defaultDafnyRoot = resolve(scriptsDir, "..");
const repoRoot = resolve(defaultDafnyRoot, "../..");
const formalReq = createRequire(resolve(repoRoot, "formal/package.json"));

const argValue = (prefix) =>
  process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);

const { scope: scopeArg, statute: statuteArg } = parseScopeAndStatute(process.argv);
const dafnyRoot = resolve(argValue("--dafny-root=") ?? defaultDafnyRoot);
const jsonPath = resolve(
  argValue("--json=") ?? join(repoRoot, "desktop/src/data/statute-coverage.json"),
);
const htmlPath = resolve(argValue("--html=") ?? join(dafnyRoot, "generated/duvet-report.html"));
const noHtml = process.argv.includes("--no-html");
const checkOnly = process.argv.includes("--check");

const LAW_FILES = { "usc-26": "federal.db", "cfr-26": "federal.db", "ca-rtc": "ca.db" };
const STATUTE_NUMBER_RE =
  /const\s+(\w+)\s*(?::\s*StatuteNumber\s*)?:=\s*StatuteNumber\(\s*(-?\d+)\s*,\s*"([^"]*)"\s*,\s*(?:Irs|Ca)SourceIds\.(\w+)\s*\)/g;
const BLOCK_ID_RE =
  /\b(?:usc-26-2025|cfr-26-2025|ca-rtc-2025|irs-[a-z0-9-]+|ca-[a-z0-9-]+|ftb-[a-z0-9-]+)::[a-zA-Z0-9_.:-]+/g;

const MAX_CLAUSE_LINES = 85;

const dafnyStr = (value) => value.toVerbatimString(false);

function dafnySeqToArray(seq) {
  const out = [];
  for (let i = 0; i < seq.length; i++) out.push(seq[i]);
  return out;
}

function lineAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

function readSourceIdMap(sourceIdsFile) {
  if (!existsSync(sourceIdsFile)) return new Map();
  const source = readFileSync(sourceIdsFile, "utf8");
  return new Map(
    [...source.matchAll(/const (\w+): string := "([^"]+)"/g)].map(([, name, id]) => [name, id]),
  );
}

/* Strips common leading whitespace across non-empty lines so Dafny snippets align flush-left. */
function dedent(text) {
  const lines = text.split("\n");
  const indents = lines
    .filter((line) => line.trim().length > 0)
    .map((line) => line.match(/^ */)?.[0].length ?? 0);
  const minIndent = indents.length > 0 ? Math.min(...indents) : 0;
  return lines
    .map((line) => line.slice(minIndent))
    .join("\n")
    .trim();
}

/* Reads contiguous `//` doc-comment lines immediately preceding a declaration line. */
function extractDocSummary(rawLines, declLineNumber) {
  const collected = [];
  for (let idx = declLineNumber - 2; idx >= 0; idx--) {
    const trimmed = rawLines[idx].trim();
    if (!trimmed.startsWith("//")) break;
    const text = trimmed.replace(/^\/\/\s*/, "").trim();
    if (!text || /^[-=]{4,}$/.test(text)) break;
    collected.unshift(text);
  }
  return collected.join(" ").trim();
}

/* Extracts each `Clause_*` function/predicate body (with balanced braces) and its doc summary. */
function extractClauseBodies(rawSource) {
  const clean = stripComments(rawSource);
  const rawFileLines = rawSource.split("\n");
  const clauses = new Map();
  const declRe = /\b(?:ghost\s+)?(?:opaque\s+)?(?:function|predicate)\s+(Clause_[A-Za-z0-9_]+)\b/g;
  let match;
  while ((match = declRe.exec(clean)) !== null) {
    const clauseName = match[1];
    const startIdx = match.index;
    const startLine = lineAt(rawSource, startIdx);
    const openBrace = clean.indexOf("{", startIdx);
    if (openBrace < 0) continue;
    let depth = 0;
    let endIdx = openBrace;
    for (let i = openBrace; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) {
          endIdx = i + 1;
          break;
        }
      }
    }
    const lineStart = rawSource.lastIndexOf("\n", startIdx) + 1;
    const snippetLines = rawSource.slice(lineStart, endIdx).split("\n");
    const clipped =
      snippetLines.length > MAX_CLAUSE_LINES
        ? [
            ...snippetLines.slice(0, MAX_CLAUSE_LINES),
            "  // … (truncated; open .dfy file for full body)",
          ]
        : snippetLines;
    clauses.set(clauseName, {
      line: startLine,
      summary: extractDocSummary(rawFileLines, startLine),
      code: dedent(clipped.join("\n")),
      cleanBody: clean.slice(openBrace, endIdx),
    });
  }
  return clauses;
}

/* Maps a compiled Dafny `TaxCore.OutOfScopeKind` value to its JSON category slug. */
function outOfScopeCategory(kind) {
  if (!kind) return "intake";
  if (kind.is_OtherForm) return "other_form";
  if (kind.is_Deferred) return "deferred";
  if (kind.is_NotFor2025) return "not_for_2025";
  return "intake";
}

/* Extracts top-level `datatype Policy|Facts|ReturnSnapshot` blocks for the Setup section. */
function extractSetupDecls(rawSource) {
  const clean = stripComments(rawSource);
  const decls = [];
  const re = /\bdatatype\s+(Policy|Facts|ReturnSnapshot)\s*=/g;
  let match;
  while ((match = re.exec(clean)) !== null) {
    const name = match[1];
    const startIdx = match.index;
    const startLine = lineAt(rawSource, startIdx);
    const openParen = clean.indexOf("(", startIdx);
    const nextLineEnd = rawSource.indexOf("\n", startIdx);
    let endIdx = nextLineEnd < 0 ? rawSource.length : nextLineEnd;
    if (openParen >= 0 && (nextLineEnd < 0 || openParen < nextLineEnd + 80)) {
      let depth = 0;
      for (let i = openParen; i < clean.length; i++) {
        if (clean[i] === "(") depth += 1;
        else if (clean[i] === ")") {
          depth -= 1;
          if (depth === 0) {
            endIdx = i + 1;
            break;
          }
        }
      }
    }
    const lineStart = rawSource.lastIndexOf("\n", startIdx) + 1;
    decls.push({ name, line: startLine, code: dedent(rawSource.slice(lineStart, endIdx)) });
  }
  return decls;
}

/* Extracts evidence URLs from CONFLICT_ADJUDICATIONS.md for a given conflict ID. */
function evidenceUrlsFor(ledger, conflictId) {
  if (!ledger) return [];
  const lines = ledger.split("\n");
  const start = lines.findIndex((line) => /^#+ /.test(line) && line.includes(conflictId));
  let sliceText = "";
  if (start >= 0) {
    const next = lines.findIndex((line, index) => index > start && /^#{1,3} /.test(line));
    sliceText = lines.slice(start, next < 0 ? undefined : next).join("\n");
  } else {
    sliceText = lines
      .filter((line) => line.startsWith("|") && line.includes(conflictId))
      .join("\n");
  }
  const urls = sliceText.match(/https?:\/\/[^\s)>\]]+/g) ?? [];
  return [...new Set(urls.map((url) => url.replace(/[.,;]+$/, "")))];
}

function openLawReaders() {
  const mainRoot = resolveMainRepoRoot();
  const opened = new Map();
  const openDb = (relPath) => {
    if (!opened.has(relPath)) {
      const resolved = resolveRepoFile(relPath, mainRoot);
      if (!existsSync(resolved)) {
        opened.set(relPath, null);
      } else {
        opened.set(relPath, new DatabaseSync(resolved, { readOnly: true }));
      }
    }
    return opened.get(relPath);
  };
  return {
    sectionInfo(sectionId) {
      const law = Object.entries(LAW_FILES).find(([prefix]) => sectionId.startsWith(prefix))?.[1];
      const db = openDb(law ? `canon/.data/law/${law}` : "canon/.data/corpus.db");
      if (!db) return { title: "", blocks: [] };
      const secRow = db
        .prepare("SELECT heading FROM ref_sections WHERE section_id = ?")
        .get(sectionId);
      const blockRows = db
        .prepare("SELECT block_id, text FROM ref_blocks WHERE section_id = ? ORDER BY ordinal")
        .all(sectionId);
      return {
        title: secRow?.heading ?? "",
        blocks: blockRows.map((row) => ({ blockId: row.block_id, text: row.text })),
      };
    },
    blockText(blockId) {
      const law = Object.entries(LAW_FILES).find(([prefix]) => blockId.startsWith(prefix))?.[1];
      const db = openDb(law ? `canon/.data/law/${law}` : "canon/.data/corpus.db");
      if (!db) return "";
      const row = db.prepare("SELECT text FROM ref_blocks WHERE block_id = ?").get(blockId);
      return row?.text ?? "";
    },
    close() {
      for (const db of opened.values()) db?.close();
    },
  };
}

function sectionNumberOf(sectionId) {
  const sec = sectionId.split("::")[2] ?? sectionId;
  const raw = sec.startsWith("s") ? sec.slice(1) : sec;
  return raw.toUpperCase();
}

function shortSectionLabel(sectionId) {
  const doc = sectionId.split("::")[0] ?? "";
  const num = sectionNumberOf(sectionId);
  if (doc.startsWith("usc-26")) return `IRC § ${num}`;
  if (doc.startsWith("cfr-26")) return `26 CFR § ${num}`;
  if (doc.startsWith("ca-rtc")) return `CA R&TC § ${num}`;
  return sectionId;
}

function sectionCitationOf(sectionId) {
  const doc = sectionId.split("::")[0] ?? "";
  const num = sectionNumberOf(sectionId);
  if (doc.startsWith("ca-rtc")) return `CA ${num}`;
  if (doc.startsWith("cfr-26")) return `26 CFR § ${num}`;
  return num;
}

function loadStatuteData(statute) {
  const { defaults } = loadStatuteBundle(statute, formalReq);
  if (!defaults || typeof defaults.Coverage !== "function") {
    throw new Error(
      `[${statute.jurisdiction}/${statute.id}] ${statute.moduleName}.Coverage() not found in ${statute.bundleFile}`,
    );
  }
  const mc = defaults.Coverage();
  const coverage = {
    moduleName: dafnyStr(mc.dtor_moduleName),
    coveredSections: dafnySeqToArray(mc.dtor_coveredSections).map(dafnyStr),
    clauseCitations: dafnySeqToArray(mc.dtor_clauseCitations).map((citation) => ({
      clauseName: dafnyStr(citation.dtor_clauseName),
      sources: dafnySeqToArray(citation.dtor_sources).map(dafnyStr),
    })),
    outOfScope: dafnySeqToArray(mc.dtor_outOfScope).map((block) => ({
      blockId: dafnyStr(block.dtor_blockId),
      reason: dafnyStr(block.dtor_reason),
      category: outOfScopeCategory(block.dtor_kind),
    })),
  };

  const conflictFn =
    defaults.ConflictRecords ?? defaults.AllConflictRecords ?? defaults.ModuleConflictRecords;
  const conflicts =
    typeof conflictFn === "function"
      ? dafnySeqToArray(conflictFn.call(defaults)).map((record) => ({
          id: dafnyStr(record.dtor_id),
          moduleName: dafnyStr(record.dtor_moduleName),
          kind: dafnyStr(record.dtor_kind),
          summary: record.dtor_summary ? dafnyStr(record.dtor_summary) : "",
          chosenLabel: dafnyStr(record.dtor_chosenLabel),
          rejectedLabel: dafnyStr(record.dtor_rejectedLabel),
          chosenStatement: record.dtor_chosenStatement ? dafnyStr(record.dtor_chosenStatement) : "",
          rejectedStatement: record.dtor_rejectedStatement
            ? dafnyStr(record.dtor_rejectedStatement)
            : "",
          chosenSource: dafnyStr(record.dtor_chosenSource),
          rejectedSource: dafnyStr(record.dtor_rejectedSource),
          whenScope: dafnyStr(record.dtor_whenScope),
          reason: dafnyStr(record.dtor_reason),
        }))
      : [];

  return { coverage, conflicts };
}

function readReleaseVersions() {
  const mainRoot = resolveMainRepoRoot();
  const readVersion = (rel) => {
    const full = resolveRepoFile(rel, mainRoot);
    if (!existsSync(full)) return null;
    try {
      return JSON.parse(readFileSync(full, "utf8")).version ?? null;
    } catch {
      return null;
    }
  };
  return {
    corpusVersion: readVersion("canon/seed/corpus.manifest.json"),
    lawVersion: readVersion("canon/seed/law.manifest.json"),
  };
}

function ensureBlockEntry(blocksMap, blockId) {
  if (!blocksMap[blockId]) {
    blocksMap[blockId] = {
      status: "uncovered",
      clauses: [],
      numbers: [],
      conflicts: [],
      outOfScope: [],
    };
  }
  return blocksMap[blockId];
}

/* Formats one compact JSON entry per line (matching form-graph.json) to keep diffs small. */
function formatCoverageJson(payload) {
  const mapEntries = (obj) =>
    Object.entries(obj).map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`);
  return `${[
    `{"version":${JSON.stringify(payload.version)},`,
    `"generatedFrom":${JSON.stringify(payload.generatedFrom)},`,
    `"totals":${JSON.stringify(payload.totals)},`,
    `"modules":[`,
    payload.modules.map((mod) => JSON.stringify(mod)).join(",\n"),
    `],`,
    `"sections":{`,
    mapEntries(payload.sections).join(",\n"),
    `},`,
    `"blocks":{`,
    mapEntries(payload.blocks).join(",\n"),
    `}}`,
  ].join("\n")}\n`;
}

function main() {
  const statutes = listStatutes(scopeArg, statuteArg, dafnyRoot);
  const lawReaders = openLawReaders();
  const modulesOut = [];
  const sectionsOut = {};
  const sectionBlocksBySection = {};
  const blocksOut = {};
  const htmlSectionBlocks = {};
  const htmlBlockTexts = {};
  const uniqueConflictIds = new Set();
  let totalNumbers = 0;

  try {
    for (const statute of statutes) {
      const tag = `${statute.jurisdiction}/${statute.id}`;
      const jurLabel = statute.jurisdiction === "irs" ? "federal" : "california";

      if (!existsSync(statute.bundleFile) || !existsSync(statute.sectionBlocksFile)) {
        console.error(
          `[${tag}] Missing compiled bundle or section-blocks.json in ${dafnyRoot}. Run \`npm --prefix formal run dafny:verify\` first.`,
        );
        process.exit(1);
      }

      const sectionBlocks =
        JSON.parse(readFileSync(statute.sectionBlocksFile, "utf8")).sections ?? {};
      for (const [secId, ids] of Object.entries(sectionBlocks)) {
        sectionBlocksBySection[secId] = ids;
      }

      const sourceIdMap = readSourceIdMap(statute.sourceIdsFile);
      const ledger = existsSync(statute.adjudicationsFile)
        ? readFileSync(statute.adjudicationsFile, "utf8")
        : "";
      const { coverage: mod, conflicts } = loadStatuteData(statute);

      const raw = readFileSync(statute.dfyFile, "utf8");
      const clean = stripComments(raw);
      const relFile = `formal/dafny/${relative(dafnyRoot, statute.dfyFile).replaceAll("\\", "/")}`;
      const clauses = extractClauseBodies(raw);
      const setupDecls = extractSetupDecls(raw);
      const numbers = [];
      let numMatch;
      STATUTE_NUMBER_RE.lastIndex = 0;
      while ((numMatch = STATUTE_NUMBER_RE.exec(clean)) !== null) {
        const [, name, valueStr, printed, constName] = numMatch;
        const blockId = sourceIdMap.get(constName);
        if (!blockId) continue;
        const lineStart = raw.lastIndexOf("\n", numMatch.index) + 1;
        const lineEnd = raw.indexOf("\n", numMatch.index);
        const code = raw.slice(lineStart, lineEnd < 0 ? raw.length : lineEnd).trim();
        numbers.push({
          name,
          value: Number(valueStr),
          printed,
          blockId,
          moduleName: mod.moduleName,
          file: relFile,
          line: lineAt(raw, numMatch.index),
          code,
        });
      }
      const converted = numbers.length > 0;

      /* Attach conflicts to every block ID named in chosenSource/rejectedSource. */
      for (const conflict of conflicts) {
        uniqueConflictIds.add(conflict.id);
        const evidenceUrls = evidenceUrlsFor(ledger, conflict.id);
        const chosenIds = new Set(conflict.chosenSource.match(BLOCK_ID_RE) ?? []);
        const rejectedIds = new Set(conflict.rejectedSource.match(BLOCK_ID_RE) ?? []);
        for (const blockId of new Set([...chosenIds, ...rejectedIds])) {
          const role =
            chosenIds.has(blockId) && rejectedIds.has(blockId)
              ? "both"
              : chosenIds.has(blockId)
                ? "chosen"
                : "rejected";
          const entry = ensureBlockEntry(blocksOut, blockId);
          if (!entry.conflicts.some((existing) => existing.id === conflict.id)) {
            entry.conflicts.push({ ...conflict, role, evidenceUrls });
          }
        }
      }

      /* Attach verified StatuteNumbers to their cited blocks. */
      for (const num of numbers) {
        const entry = ensureBlockEntry(blocksOut, num.blockId);
        entry.numbers.push({
          name: num.name,
          value: num.value,
          printed: num.printed,
          moduleName: num.moduleName,
          file: num.file,
          line: num.line,
        });
        totalNumbers += 1;
      }

      /* Build intra-module caller map (`usedBy`) and StatuteNumber lookup for inline code badges. */
      const primaryBlockOfClause = new Map();
      for (const citation of mod.clauseCitations) {
        const statuteBlock = citation.sources.find((src) => /^(?:usc-26|cfr-26|ca-rtc)-/.test(src));
        if (statuteBlock) primaryBlockOfClause.set(citation.clauseName, statuteBlock);
      }
      const callersByClause = new Map();
      for (const [callerName, callerInfo] of clauses.entries()) {
        for (const calleeName of clauses.keys()) {
          if (calleeName === callerName) continue;
          if (new RegExp(`\\b${calleeName}\\b`).test(callerInfo.cleanBody)) {
            const list = callersByClause.get(calleeName) ?? [];
            list.push({
              name: callerName,
              summary: callerInfo.summary,
              blockId: primaryBlockOfClause.get(callerName),
            });
            callersByClause.set(calleeName, list);
          }
        }
      }
      const numberByConst = new Map(
        numbers.map((num) => [num.name, { value: num.value, printed: num.printed }]),
      );

      /* Attach Clause_* source bodies to cited blocks. */
      const citedByModule = new Set();
      for (const citation of mod.clauseCitations) {
        const body = clauses.get(citation.clauseName);
        const constants = {};
        if (body) {
          for (const [constName, info] of numberByConst.entries()) {
            if (new RegExp(`\\b${constName}\\b`).test(body.cleanBody)) {
              constants[constName] = info;
            }
          }
        }
        const usedBy = (callersByClause.get(citation.clauseName) ?? []).map((caller) => ({
          name: caller.name,
          ...(caller.summary ? { summary: caller.summary } : {}),
          ...(caller.blockId ? { blockId: caller.blockId } : {}),
        }));
        const clauseRef = {
          moduleName: mod.moduleName,
          file: relFile,
          line: body?.line ?? 1,
          name: citation.clauseName,
          ...(body?.summary ? { summary: body.summary } : {}),
          code: body?.code ?? `// ${citation.clauseName} (open ${relFile})`,
          ...(Object.keys(constants).length > 0 ? { constants } : {}),
          ...(usedBy.length > 0 ? { usedBy } : {}),
        };
        for (const blockId of citation.sources) {
          citedByModule.add(blockId);
          const entry = ensureBlockEntry(blocksOut, blockId);
          entry.status = "cited";
          if (
            !entry.clauses.some(
              (existing) =>
                existing.moduleName === clauseRef.moduleName && existing.name === clauseRef.name,
            )
          ) {
            entry.clauses.push(clauseRef);
          }
        }
      }

      /* Attach explicit out-of-scope justifications. */
      const oosByModule = new Set();
      for (const oos of mod.outOfScope) {
        oosByModule.add(oos.blockId);
        const entry = ensureBlockEntry(blocksOut, oos.blockId);
        if (entry.status !== "cited") entry.status = "out_of_scope";
        if (!entry.outOfScope.some((existing) => existing.moduleName === mod.moduleName)) {
          entry.outOfScope.push({
            moduleName: mod.moduleName,
            file: relFile,
            reason: oos.reason,
            category: oos.category,
          });
        }
      }

      for (const sectionId of mod.coveredSections) {
        if (!sectionsOut[sectionId]) {
          sectionsOut[sectionId] = {
            sectionId,
            shortLabel: shortSectionLabel(sectionId),
            citation: sectionCitationOf(sectionId),
            title: "",
            jurisdiction: jurLabel,
            modules: [],
            convertedModules: [],
            totalBlocks: 0,
            citedBlocks: 0,
            outOfScopeBlocks: 0,
            uncoveredBlocks: 0,
            numberCount: 0,
            conflictCount: 0,
          };
        }
        const secSummary = sectionsOut[sectionId];
        if (!secSummary.modules.includes(mod.moduleName)) secSummary.modules.push(mod.moduleName);
        if (converted && !secSummary.convertedModules.includes(mod.moduleName)) {
          secSummary.convertedModules.push(mod.moduleName);
        }
        for (const blockId of sectionBlocks[sectionId] ?? []) ensureBlockEntry(blocksOut, blockId);
      }

      modulesOut.push({
        moduleName: mod.moduleName,
        jurisdiction: jurLabel,
        file: relFile,
        converted,
        coveredSections: mod.coveredSections,
        citedBlockCount: citedByModule.size,
        outOfScopeBlockCount: oosByModule.size,
        numberCount: numbers.length,
        conflictCount: conflicts.length,
        setupDecls,
        constantDecls: numbers.map((num) => ({
          name: num.name,
          value: num.value,
          printed: num.printed,
          blockId: num.blockId,
          line: num.line,
          code: num.code,
        })),
      });
    }

    /* Populate section-level totals, official titles, and verbatim law text for the HTML viewer. */
    for (const sectionId of Object.keys(sectionsOut)) {
      const secSummary = sectionsOut[sectionId];
      const dbInfo = lawReaders.sectionInfo(sectionId);
      const manifestIds = sectionBlocksBySection[sectionId] ?? [];
      const orderedIds =
        dbInfo.blocks.length > 0 ? dbInfo.blocks.map((block) => block.blockId) : manifestIds;
      secSummary.title = dbInfo.title;
      for (const dbBlock of dbInfo.blocks) htmlBlockTexts[dbBlock.blockId] = dbBlock.text;
      for (const blockId of orderedIds) {
        ensureBlockEntry(blocksOut, blockId);
        if (!(blockId in htmlBlockTexts)) htmlBlockTexts[blockId] = lawReaders.blockText(blockId);
      }
      htmlSectionBlocks[sectionId] = {
        shortLabel: secSummary.shortLabel,
        title: dbInfo.title,
        blockIds: orderedIds,
      };

      let cited = 0;
      let outOfScope = 0;
      let uncovered = 0;
      let numCount = 0;
      const secConflicts = new Set();
      for (const blockId of orderedIds) {
        const entry = blocksOut[blockId];
        if (entry.status === "cited") cited += 1;
        else if (entry.status === "out_of_scope") outOfScope += 1;
        else uncovered += 1;
        numCount += entry.numbers.length;
        for (const conflict of entry.conflicts) secConflicts.add(conflict.id);
      }
      secSummary.totalBlocks = orderedIds.length;
      secSummary.citedBlocks = cited;
      secSummary.outOfScopeBlocks = outOfScope;
      secSummary.uncoveredBlocks = uncovered;
      secSummary.numberCount = numCount;
      secSummary.conflictCount = secConflicts.size;
    }
  } finally {
    lawReaders.close();
  }

  /* Sort sections deterministically: Federal first, then California, numerically by section number. */
  const sectionOrder = Object.keys(sectionsOut).sort((left, right) => {
    const leftSec = sectionsOut[left];
    const rightSec = sectionsOut[right];
    if (leftSec.jurisdiction !== rightSec.jurisdiction) {
      return leftSec.jurisdiction === "federal" ? -1 : 1;
    }
    return left.localeCompare(right, "en", { numeric: true });
  });

  let totalBlocks = 0;
  let totalCited = 0;
  let totalOos = 0;
  let totalUncov = 0;
  for (const sectionId of sectionOrder) {
    const sec = sectionsOut[sectionId];
    totalBlocks += sec.totalBlocks;
    totalCited += sec.citedBlocks;
    totalOos += sec.outOfScopeBlocks;
    totalUncov += sec.uncoveredBlocks;
  }

  const release = readReleaseVersions();
  const desktopPayload = {
    version: 1,
    generatedFrom: {
      scope: scopeArg,
      corpusVersion: release.corpusVersion,
      lawVersion: release.lawVersion,
    },
    totals: {
      modules: modulesOut.length,
      convertedModules: modulesOut.filter((mod) => mod.converted).length,
      sections: sectionOrder.length,
      blocks: totalBlocks,
      citedBlocks: totalCited,
      outOfScopeBlocks: totalOos,
      uncoveredBlocks: totalUncov,
      numbers: totalNumbers,
      conflicts: uniqueConflictIds.size,
    },
    modules: modulesOut,
    sections: Object.fromEntries(sectionOrder.map((id) => [id, sectionsOut[id]])),
    blocks: blocksOut,
  };

  const nextJson = formatCoverageJson(desktopPayload);

  if (checkOnly) {
    const current = existsSync(jsonPath) ? readFileSync(jsonPath, "utf8") : null;
    if (current !== nextJson) {
      console.error(
        `Stale statute coverage JSON: ${jsonPath}. Run \`npm --prefix formal run dafny:duvet\`.`,
      );
      process.exit(1);
    }
    console.log(
      `Statute coverage JSON is UP TO DATE (${desktopPayload.totals.modules} modules, ${desktopPayload.totals.sections} sections)`,
    );
    process.exit(0);
  }

  mkdirSync(dirname(jsonPath), { recursive: true });
  writeFileSync(jsonPath, nextJson, "utf8");
  console.log(
    `Wrote ${jsonPath} (${desktopPayload.totals.modules} modules, ${desktopPayload.totals.sections} sections, ${desktopPayload.totals.citedBlocks} cited / ${desktopPayload.totals.outOfScopeBlocks} out-of-scope / ${desktopPayload.totals.numbers} numbers / ${desktopPayload.totals.conflicts} conflicts)`,
  );

  if (!noHtml) {
    const htmlSections = {};
    for (const sectionId of sectionOrder) {
      htmlSections[sectionId] = {
        ...sectionsOut[sectionId],
        ...(htmlSectionBlocks[sectionId] ?? {
          shortLabel: shortSectionLabel(sectionId),
          title: "",
          blockIds: [],
        }),
      };
    }
    const htmlBlocks = {};
    for (const [blockId, entry] of Object.entries(blocksOut)) {
      htmlBlocks[blockId] = { ...entry, text: htmlBlockTexts[blockId] ?? "" };
    }
    const html = renderDuvetHtml({
      totals: desktopPayload.totals,
      sectionsOrder: sectionOrder,
      sections: htmlSections,
      blocks: htmlBlocks,
    });
    mkdirSync(dirname(htmlPath), { recursive: true });
    writeFileSync(htmlPath, html, "utf8");
    console.log(`Wrote standalone Duvet HTML workbench: ${htmlPath}`);
  }
}

main();
