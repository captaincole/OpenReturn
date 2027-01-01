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
  chosenLabel: string;
  rejectedLabel: string;
  chosenSource: string;
  rejectedSource: string;
  whenScope: string;
  reason: string;
  role: "chosen" | "rejected" | "both";
  evidenceUrls: string[];
}

export interface OutOfScopeRef {
  moduleName: string;
  file: string;
  reason: string;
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
