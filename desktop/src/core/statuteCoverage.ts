/*
 * Formal statute verification coverage for the Reference Library Law Reader.
 * `npm --prefix formal run dafny:duvet` writes `desktop/src/data/statute-coverage.json`
 * directly from compiled Dafny modules, StatuteNumber quotes, and conflict ledgers.
 */
import coverageUrl from "../data/statute-coverage.json?url";

export interface ClauseCallerRef {
  name: string;
  summary?: string;
  blockId?: string;
}

export interface ClauseConstantRef {
  value: number;
  printed: string;
}

export interface ClauseRef {
  moduleName: string;
  file: string;
  line: number;
  name: string;
  summary?: string;
  code: string;
  constants?: Partial<Record<string, ClauseConstantRef>>;
  usedBy?: ClauseCallerRef[];
}

export interface NumberQuoteRef {
  name: string;
  value: number;
  printed: string;
  moduleName: string;
  file: string;
  line: number;
}

export interface ConflictRef {
  id: string;
  moduleName: string;
  kind: string;
  summary?: string;
  chosenLabel: string;
  rejectedLabel: string;
  chosenStatement?: string;
  rejectedStatement?: string;
  chosenSource: string;
  rejectedSource: string;
  whenScope: string;
  reason: string;
  role: "chosen" | "rejected" | "both";
  evidenceUrls: string[];
}

export interface ConflictSourceRef {
  label: string;
  blockId: string | null;
  isLaw: boolean;
}

export type OutOfScopeCategory = "intake" | "other_form" | "deferred" | "not_for_2025";

export const OUT_OF_SCOPE_CATEGORIES: readonly OutOfScopeCategory[] = [
  "intake",
  "deferred",
  "other_form",
  "not_for_2025",
];

export const OUT_OF_SCOPE_META: Readonly<
  Record<OutOfScopeCategory, { label: string; description: string }>
> = {
  intake: {
    label: "Intake (Cade)",
    description: "Determined from your documents and intake answers before this calculation runs.",
  },
  deferred: {
    label: "Deferred",
    description: "Applies to some 2025 returns, but this checker does not verify it yet.",
  },
  other_form: {
    label: "Other form",
    description: "Applies to a 2025 return, but is calculated on a different form.",
  },
  not_for_2025: {
    label: "Not for 2025",
    description:
      "Does not affect a 2025 individual return (heading, cross-reference, corporate rule, or another tax year).",
  },
};

export interface OutOfScopeRef {
  moduleName: string;
  file: string;
  reason: string;
  category?: OutOfScopeCategory;
}

export type BlockCoverageStatus = "cited" | "out_of_scope" | "uncovered";

export interface BlockCoverageEntry {
  status: BlockCoverageStatus;
  clauses: ClauseRef[];
  numbers: NumberQuoteRef[];
  conflicts: ConflictRef[];
  outOfScope: OutOfScopeRef[];
}

export interface SectionCoverageSummary {
  sectionId: string;
  shortLabel: string;
  citation: string;
  title: string;
  jurisdiction: "federal" | "california";
  modules: string[];
  convertedModules: string[];
  totalBlocks: number;
  citedBlocks: number;
  outOfScopeBlocks: number;
  uncoveredBlocks: number;
  numberCount: number;
  conflictCount: number;
}

export interface ModuleSetupDecl {
  name: string;
  line: number;
  code: string;
}

export interface ModuleConstantDecl {
  name: string;
  value: number;
  printed: string;
  blockId: string;
  line: number;
  code: string;
}

export interface ModuleCoverageSummary {
  moduleName: string;
  jurisdiction: "federal" | "california";
  file: string;
  converted: boolean;
  coveredSections: string[];
  citedBlockCount: number;
  outOfScopeBlockCount: number;
  numberCount: number;
  conflictCount: number;
  setupDecls?: ModuleSetupDecl[];
  constantDecls?: ModuleConstantDecl[];
}

export interface StatuteCoverageData {
  version: 1;
  generatedFrom: {
    scope: string;
    corpusVersion: string | null;
    lawVersion: string | null;
  };
  totals: {
    modules: number;
    convertedModules: number;
    sections: number;
    blocks: number;
    citedBlocks: number;
    outOfScopeBlocks: number;
    uncoveredBlocks: number;
    numbers: number;
    conflicts: number;
  };
  modules: ModuleCoverageSummary[];
  sections: Record<string, SectionCoverageSummary>;
  blocks: Record<string, BlockCoverageEntry>;
}

export interface HighlightedSegment {
  text: string;
  number?: NumberQuoteRef;
}

const UPPERCASE_WORDS = /\b(Agi|Magi|Qbi|Salt|Mfs|Ssn|Gst|Reit|Ptp|Actc|Ctc|Odc)\b/g;

/** Converts a `Clause_164_b7Bi_PhasedownReduction` identifier into `"Phasedown Reduction"`. */
export function humanizeClauseName(name: string): string {
  const withoutPrefix = name
    .replace(/^Clause_[A-Za-z0-9]+_/, "")
    .replace(/^(?:(?:[a-z0-9]+|[A-Z]|[a-z][0-9][A-Za-z0-9]*)_)+/, "");
  return withoutPrefix
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .replace(UPPERCASE_WORDS, (word) => word.toUpperCase());
}

/** Converts a CamelCase Dafny enum label into plain sentence case, e.g. `"HalveAfterFloor"` -> `"Halve after floor"`. */
export function humanizePolicyLabel(label: string): string {
  const spaced = label
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([0-9])/g, "$1 $2")
    .replaceAll("_", " ")
    .trim();
  if (!spaced) return label;
  const lowered = spaced[0] + spaced.slice(1).toLowerCase();
  return lowered.replace(/\b(agi|magi|qbi|salt|mfs|ssn|gst|reit|ptp|actc|ctc|odc)\b/gi, (word) =>
    word.toUpperCase(),
  );
}

/** Compact section citation without leading title prefix, e.g. `"26 U.S.C. § 164(b)(6)"` -> `"§ 164(b)(6)"`. */
export function shortCitation(citation: string): string {
  const idx = citation.indexOf("§");
  return idx >= 0 ? citation.slice(idx) : citation;
}

const CORPUS_FORM_LABELS: Readonly<Record<string, string>> = {
  "1040sa": "Schedule A",
  "1040sb": "Schedule B",
  "1040sc": "Schedule C",
  "1040sd": "Schedule D",
  "1040se": "Schedule E",
  "1040s1": "Schedule 1",
  "1040s2": "Schedule 2",
  "1040s3": "Schedule 3",
  "1040s8": "Schedule 8812",
  "1040": "Form 1040",
};

function formatSubdivisionPath(pathPart: string | undefined): string {
  if (!pathPart) return "";
  return pathPart
    .split("-")
    .filter(Boolean)
    .map((segment) => `(${segment})`)
    .join("");
}

function formatSingleSource(token: string): ConflictSourceRef {
  const lawMatch = /^(usc-26|cfr-26|ca-rtc)-\d+::sec::s([^:]+)(?:::(.+))?$/.exec(token);
  if (lawMatch) {
    const [, book, rawSec, sub] = lawMatch;
    const sec = book === "usc-26" ? rawSec.toUpperCase() : rawSec;
    const prefix = book === "cfr-26" ? "26 CFR § " : book === "ca-rtc" ? "CA R&TC § " : "§ ";
    return { label: `${prefix}${sec}${formatSubdivisionPath(sub)}`, blockId: token, isLaw: true };
  }
  const corpusMatch = /^(irs|ca)-([a-z0-9]+)-(face|inst|pub)-(\d{4})::/.exec(token);
  if (corpusMatch) {
    const [, jur, formKey, kind, year] = corpusMatch;
    const formName = CORPUS_FORM_LABELS[formKey] ?? `Form ${formKey.toUpperCase()}`;
    const suffix = kind === "inst" ? " Instructions" : kind === "pub" ? " Publication" : "";
    const prefix = jur === "ca" ? "CA " : "";
    return { label: `${year} ${prefix}${formName}${suffix}`, blockId: token, isLaw: false };
  }
  return { label: token, blockId: null, isLaw: false };
}

/** Parses a `;`-delimited conflict source string into deduplicated readable refs and law links. */
export function parseConflictSources(raw: string): ConflictSourceRef[] {
  const seen = new Set<string>();
  const refs: ConflictSourceRef[] = [];
  for (const part of raw.split(";")) {
    const token = part.trim();
    if (!token) continue;
    const formatted = formatSingleSource(token);
    const dedupeKey = formatted.isLaw ? (formatted.blockId ?? formatted.label) : formatted.label;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    refs.push(formatted);
  }
  return refs;
}

let cachedCoverage: Promise<StatuteCoverageData> | null = null;

/** Loads the generated statute coverage map once when a law page is opened. */
export function loadStatuteCoverage(): Promise<StatuteCoverageData> {
  cachedCoverage ??= fetch(coverageUrl).then(
    (response) => response.json() as Promise<StatuteCoverageData>,
  );
  return cachedCoverage;
}

/** Section prefix of a law block id, e.g. `usc-26-2025::sec::s55::d-1` -> `usc-26-2025::sec::s55`. */
export function sectionIdOfBlock(blockId: string): string {
  return blockId.split("::").slice(0, 3).join("::");
}

/** Verified statute sections for a Reference Library law jurisdiction. */
export function verifiedSectionsFor(
  data: StatuteCoverageData | null,
  jurisdiction: "federal" | "CA",
): SectionCoverageSummary[] {
  if (!data) return [];
  const wanted = jurisdiction === "CA" ? "california" : "federal";
  return Object.values(data.sections).filter((section) => section.jurisdiction === wanted);
}

const SOURCE_PREFIX: Record<"statute" | "regulations" | "california", string> = {
  statute: "usc-26",
  regulations: "cfr-26",
  california: "ca-rtc",
};

/** Indexes verified sections for one law book by uppercase section number (e.g. `24`, `199A`). */
export function verifiedSectionsByNumber(
  data: StatuteCoverageData | null,
  source: "statute" | "regulations" | "california",
): Readonly<Record<string, SectionCoverageSummary>> {
  if (!data) return {};
  const prefix = SOURCE_PREFIX[source];
  const indexed: Record<string, SectionCoverageSummary> = {};
  for (const section of Object.values(data.sections)) {
    if (!section.sectionId.startsWith(prefix)) continue;
    const raw = section.sectionId.split("::")[2] ?? "";
    const num = (raw.startsWith("s") ? raw.slice(1) : raw).toUpperCase();
    if (num) indexed[num] = section;
  }
  return indexed;
}

interface QuoteMatch {
  start: number;
  end: number;
  number: NumberQuoteRef;
}

function collectMatches(text: string, numbers: readonly NumberQuoteRef[]): QuoteMatch[] {
  const matches: QuoteMatch[] = [];
  for (const item of numbers) {
    if (!item.printed) continue;
    const escaped = item.printed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    const pattern = new RegExp(`(?<![\\d,.])${escaped}(?![\\d]|[,.]\\d)`, "g");
    let found = pattern.exec(text);
    while (found !== null) {
      matches.push({ start: found.index, end: found.index + found[0].length, number: item });
      found = pattern.exec(text);
    }
  }
  return matches.sort((left, right) => left.start - right.start || right.end - left.end);
}

/** Splits statute text into plain runs and exact verified `StatuteNumber` quote highlights. */
export function highlightQuotedNumbers(
  text: string,
  numbers: readonly NumberQuoteRef[],
): HighlightedSegment[] {
  if (numbers.length === 0 || !text) return [{ text }];
  const matches = collectMatches(text, numbers);
  if (matches.length === 0) return [{ text }];

  const segments: HighlightedSegment[] = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor) segments.push({ text: text.slice(cursor, match.start) });
    segments.push({ text: text.slice(match.start, match.end), number: match.number });
    cursor = match.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}
