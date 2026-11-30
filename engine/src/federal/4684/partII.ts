/*
 * Form 4684 Section B, Part II (lines 29–39): one summary of every Section B
 * Part I (section-b-business-and-income-producing::b01, "Use one Section B,
 * Part II, to combine all Sections B, Part I"). Losses are positive amounts
 * (the form prints the parentheses); lines 31 and 38a are a net gain or (loss),
 * negative for a loss.
 */

import { sumOrBlank } from "../../money.js";
import type { PartI, PartIIRow } from "./sectionB.js";

/* Lines 29 and 34 have two rows each (part-ii-column-a::b01, "If you have more than two casualties or thefts, attach an additional sheet"). */
export const PART_II_ROWS = 2;
export const PART_II_SHEETS_GAP =
  "More than two casualties or thefts on line 29 or line 34 need Form 4684's additional sheet, which the engine does not prepare.";

export interface ColumnTotals {
  businessLoss: number | undefined;
  incomeProducingLoss: number | undefined;
  gain: number | undefined;
}

export interface PartIILines {
  line29: PartIIRow[];
  line30: ColumnTotals;
  line31: number | undefined;
  line32: number | undefined;
  /* Blank: a recapture gain is a gap of its Part I (sectionB.ts RECAPTURE_GAP). */
  line33: number | undefined;
  line34: PartIIRow[];
  line35: Omit<ColumnTotals, "gain">;
  line36: number | undefined;
  line37: number | undefined;
  line38a: number | undefined;
  line38b: number | undefined;
  line39: number | undefined;
}

/* Part II, or why it cannot be figured; undefined lines while a Part I waits. */
export interface SectionBTotals {
  partsI: PartI[];
  partII: PartIILines | undefined;
  gap: string | undefined;
  waits: boolean;
}

function columnTotals(rows: readonly PartIIRow[]): ColumnTotals {
  return {
    businessLoss: sumOrBlank(...rows.map((row) => row.businessLoss)),
    incomeProducingLoss: sumOrBlank(...rows.map((row) => row.incomeProducingLoss)),
    gain: sumOrBlank(...rows.map((row) => row.gain)),
  };
}

/* Line 31: "Combine line 30, columns (b)(i) and (c)" (the loss subtracts). */
function line31Of(totals: ColumnTotals): number | undefined {
  if (totals.businessLoss === undefined && totals.gain === undefined) return undefined;
  return (totals.gain ?? 0) - (totals.businessLoss ?? 0);
}

/*
 * Lines 38a, 38b and 39 (the form's text): when the loss on line 37 is more than
 * the gain on line 36, 38a combines line 35 (b)(i) with line 36 and 38b is line
 * 35 (b)(ii); otherwise line 39 combines lines 36 and 37.
 */
function longTermResult(line35: PartIILines["line35"], line36?: number, line37?: number) {
  const none = { line38a: undefined, line38b: undefined, line39: undefined };
  if (line36 === undefined && line37 === undefined) return none;
  const gains = line36 ?? 0;
  const losses = line37 ?? 0;
  if (losses > gains) {
    const loss = line35.businessLoss === undefined ? undefined : -line35.businessLoss;
    return { ...none, line38a: sumOrBlank(line36, loss), line38b: line35.incomeProducingLoss };
  }
  return { ...none, line39: gains - losses };
}

export function partIILines(partsI: readonly PartI[]): PartIILines {
  const line29 = partsI.flatMap((part) => (part.shortTerm ? [part.shortTerm] : []));
  const line34 = partsI.flatMap((part) => (part.longTerm ? [part.longTerm] : []));
  const line30 = columnTotals(line29);
  const longTotals = columnTotals(line34);
  const line35 = {
    businessLoss: longTotals.businessLoss,
    incomeProducingLoss: longTotals.incomeProducingLoss,
  };
  const line33 = undefined;
  const line36 = sumOrBlank(line33, longTotals.gain);
  const line37 = sumOrBlank(line35.businessLoss, line35.incomeProducingLoss);
  return {
    line29,
    line30,
    line31: line31Of(line30),
    line32: line30.incomeProducingLoss,
    line33,
    line34,
    line35,
    line36,
    line37,
    ...longTermResult(line35, line36, line37),
  };
}

/* Every Part I, in order, and Part II over them; undefined with none. */
export function sectionBTotals(partsI: PartI[]): SectionBTotals | undefined {
  if (partsI.length === 0) return undefined;
  const gap = partsI.find((part) => part.gap !== undefined)?.gap;
  const waits = partsI.some((part) => part.waits);
  const lines = partIILines(partsI);
  const tooMany = lines.line29.length > PART_II_ROWS || lines.line34.length > PART_II_ROWS;
  const allGaps = gap ?? (tooMany ? PART_II_SHEETS_GAP : undefined);
  return { partsI, partII: allGaps || waits ? undefined : lines, gap: allGaps, waits };
}
