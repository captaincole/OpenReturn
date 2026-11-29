/*
 * Schedule E-1, pages 2 and 3: one box per line and column (earnings.ts).
 * A related constructive U.S. shareholder (Categories 1c and 5c alone) "can
 * leave Schedule E-1 blank" (the chart's note 2,
 * irs-5471-inst-2025::sec::schedule-a::b01): its boxes stay blank.
 */

import { PTEP_GROUP_CODES, type ScheduleE1Column } from "../../facts/index.js";
import { cellOf, fromFigures, type Bindings } from "./copy.js";
import { E1_LINE_COLUMNS, E1_LINES, type E1Line } from "./earnings.js";

/* The line as the field names it: line1a → "1a". */
const lineName = (line: E1Line) => line.slice("line".length);

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];

const INCOME_COLUMN_LETTERS: Partial<Record<ScheduleE1Column, string>> = {
  subpart_f: "a",
  tested: "b",
  residual: "c",
  suspended: "d",
};

/* Columns (a) to (d) are on page 2, the ten PTEP columns (e)(i) to (e)(x) on page 3. */
function fieldOf(line: E1Line, column: ScheduleE1Column): string {
  const letter = INCOME_COLUMN_LETTERS[column];
  if (letter !== undefined) return `1.sched_e1.${lineName(line)}_col_${letter}`;
  const roman = ROMAN[PTEP_GROUP_CODES.indexOf(column as (typeof PTEP_GROUP_CODES)[number])];
  return `2.sched_e1.${lineName(line)}_col_e_${roman}`;
}

function earningsBindingsOf(): Bindings {
  const out: Bindings = {};
  for (const line of E1_LINES) {
    for (const column of E1_LINE_COLUMNS[line]) {
      out[fieldOf(line, column)] = fromFigures((figures, copy) =>
        copy.completesE1 ? cellOf(figures.earnings[line][column]) : undefined,
      );
    }
  }
  return out;
}

export const earningsBindings: Bindings = earningsBindingsOf();
