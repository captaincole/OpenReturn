/*
 * The 2025 California 2EZ Tables (Form 540 2EZ line 17). FTB publishes one PDF
 * for each table: single, married/RDP filing jointly or qualifying surviving
 * spouse/RDP, and head of household. Each row is "At Least", "But Not Over",
 * then the tax for 0, 1, 2 and 3 dependents: six numbers. The first row starts
 * at 0 ("0 18,956 0 0 0 0"). The header and the notes repeat on every page and
 * have no line of that shape, so lines are filtered by shape.
 */

import { extractText } from "unpdf";

export interface Ca2EZTaxTableRow {
  low: number;
  high: number;
  dependents0: number;
  dependents1: number;
  dependents2: number;
  dependents3: number;
}

export interface Ca2EZParseResult {
  rows: Ca2EZTaxTableRow[];
  diagnostics: { pagesInspected: number; linesInspected: number; linesAccepted: number };
}

const CELL = String.raw`([\d,]+)`;
const ROW_PATTERN = new RegExp(`^${CELL}\\s+${CELL}\\s+${CELL}\\s+${CELL}\\s+${CELL}\\s+${CELL}$`);

const wholeDollars = (cell: string) => Number(cell.replaceAll(",", ""));

export async function parseCa2EZTaxTable(pdfBytes: Uint8Array): Promise<Ca2EZParseResult> {
  const result = await extractText(pdfBytes);
  const rows: Ca2EZTaxTableRow[] = [];
  let linesInspected = 0;
  for (const page of result.text) {
    for (const rawLine of page.split("\n")) {
      const line = rawLine.trim();
      if (!line) continue;
      linesInspected++;
      const match = line.match(ROW_PATTERN);
      if (!match) continue;
      const [low, high, dependents0, dependents1, dependents2, dependents3] = match
        .slice(1)
        .map(wholeDollars) as [number, number, number, number, number, number];
      if (low >= high) continue;
      rows.push({ low, high, dependents0, dependents1, dependents2, dependents3 });
    }
  }
  // A page prints three columns of rows: sort them by amount.
  rows.sort((first, second) => first.low - second.low);
  return {
    rows,
    diagnostics: { pagesInspected: result.totalPages, linesInspected, linesAccepted: rows.length },
  };
}

export interface Ca2EZCoverage {
  ok: boolean;
  minIncome: number;
  maxIncome: number;
  rowCount: number;
  gaps: { after: number; before: number }[];
  overlaps: { low: number; previousHigh: number }[];
}

/*
 * The rows are "at least .. but not over": `high` is inclusive, so the next
 * row's `low` is `high + 1`. The first row starts at 0.
 */
export function validateCa2EZCoverage(rows: Ca2EZTaxTableRow[]): Ca2EZCoverage {
  const gaps: Ca2EZCoverage["gaps"] = [];
  const overlaps: Ca2EZCoverage["overlaps"] = [];
  for (let index = 1; index < rows.length; index++) {
    const previous = rows[index - 1]!;
    const current = rows[index]!;
    if (current.low > previous.high + 1) gaps.push({ after: previous.high, before: current.low });
    else if (current.low <= previous.high) {
      overlaps.push({ low: current.low, previousHigh: previous.high });
    }
  }
  const first = rows[0];
  const last = rows[rows.length - 1];
  return {
    ok: first !== undefined && first.low === 0 && gaps.length === 0 && overlaps.length === 0,
    minIncome: first?.low ?? 0,
    maxIncome: last?.high ?? 0,
    rowCount: rows.length,
    gaps,
    overlaps,
  };
}
