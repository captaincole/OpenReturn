/*
 * The copy being printed and the row helper every section shares. A part
 * prints only when the filer's categories complete it (lines.ts
 * scheduleOParts); while its answers are missing, its rows are blank and the
 * part fact key is in the form's missingInputs (resolveInfo.ts).
 */

import type { BindingFn } from "../../defineForm.js";
import type { ForeignCorporationScheduleOValue } from "../../facts/index.js";
import { overflowGap } from "../5471/copy.js";
import type { ScheduleOCopy } from "./copies.js";
import type { Form5471ScheduleOFilingInfo } from "./filingInfo.js";
import type { ScheduleOParts } from "./lines.js";
import type { Form5471ScheduleO } from "./types.js";

export type Fn = BindingFn<Form5471ScheduleO, Form5471ScheduleOFilingInfo, keyof Form5471ScheduleO>;
/* A part's bindings by field key; bindings.ts types the whole set once for defineForm. */
export type Bindings = Record<string, Fn>;
export type FormBindings = Partial<{
  [K in keyof Form5471ScheduleO]: BindingFn<Form5471ScheduleO, Form5471ScheduleOFilingInfo, K>;
}>;

export function copyOf(info: Form5471ScheduleOFilingInfo): ScheduleOCopy | undefined {
  return info.form5471ScheduleO?.copies[info.form5471ScheduleOCopyIndex ?? 0];
}

/* A field of the copy: blank with no copy. */
export const fromCopy =
  (pick: (copy: ScheduleOCopy, info: Form5471ScheduleOFilingInfo) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/* One table of the schedule: its part, its rows in the fact, and how many rows the form prints. */
export interface Table<Row> {
  part: keyof ScheduleOParts;
  rowsOf: (answers: ForeignCorporationScheduleOValue) => readonly Row[] | undefined;
  printed: number;
  /* The rows' name in the gap reason: "acquisitions". */
  what: string;
}

export type RowPick<Row> = (
  entry: Row,
  copy: ScheduleOCopy,
  info: Form5471ScheduleOFilingInfo,
) => unknown;

/*
 * One field of one row. Blank when the part is not completed, its answers are
 * missing or the row is empty. The last printed row names the gap when more
 * rows are stated: "complete all entry spaces in the section and attach the
 * remaining information on additional sheets"
 * (irs-5471-inst-2025::sec::specific-instructions::b01), and the engine
 * writes no sheets.
 */
export function rowField<Row>(table: Table<Row>, row: number, pick: RowPick<Row>): Fn {
  return (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined || !copy[table.part] || copy.answers === undefined) return undefined;
    const rows = table.rowsOf(copy.answers);
    if (rows === undefined) return undefined;
    if (row === table.printed && rows.length > table.printed) {
      return overflowGap(table.what, rows.length, table.printed);
    }
    const entry = rows[row - 1];
    return entry === undefined ? undefined : (pick(entry, copy, info) as never);
  };
}

/* The mark in a column's field id where the row number goes: "0.part1.row_#_col_a". */
export const ROW_MARK = "#";

/* The bindings of one table: each column's field id, with ROW_MARK for the row, and its pick, for every printed row. */
export function tableBindings<Row>(
  table: Table<Row>,
  columns: Record<string, RowPick<Row>>,
): Bindings {
  const out: Bindings = {};
  for (let row = 1; row <= table.printed; row++) {
    for (const [column, pick] of Object.entries(columns)) {
      out[column.replace(ROW_MARK, String(row))] = rowField(table, row, pick);
    }
  }
  return out;
}
