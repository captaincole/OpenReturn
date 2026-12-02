/*
 * The table rows of Form 6781: line 1 (Part I), lines 10 and 12 (Part II) and
 * line 14 (Part III). A table with more rows than the form prints is a gap on
 * each of its rows; the totals still count every row.
 */

import type { BindingFn } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form6781FilingInfo } from "./filingInfo.js";
import { LINE_1_ROW_COUNT, line1Columns, type Line1Row } from "./lines.js";
import type { Form6781Plan } from "./plan.js";
import {
  LINE_10_ROW_COUNT,
  LINE_12_ROW_COUNT,
  LINE_14_ROW_COUNT,
  type GainRow,
  type LossRow,
  type YearEndRow,
} from "./straddles.js";
import type { Form6781 } from "./types.js";

type Fn = BindingFn<Form6781, Form6781FilingInfo, keyof Form6781>;
export type Bindings = Partial<{
  [K in keyof Form6781]: BindingFn<Form6781, Form6781FilingInfo, K>;
}>;
type Cell = string | number | undefined;

/*
 * Line 1 prints three rows, lines 10 and 12 two each, line 14 three. Part II
 * says "Attach a separate statement listing each straddle and its components"
 * (irs-6781-form-2025::sec::face-part-ii::b01), but the instructions give no
 * rule for rows the table has no room for, and the engine writes no statement.
 */
const overflow = (line: string, count: number) =>
  unsupported(
    `Line ${line} prints ${count} rows and the facts need more; the engine writes no continuation statement, so the rows do not print. The totals count every row.`,
  );

interface Table<Row> {
  line: string;
  count: number;
  rows: (plan: Form6781Plan) => Row[];
  columns: Record<string, (row: Row) => Cell>;
}

function tableBindings<Row>(table: Table<Row>): Bindings {
  const out: Record<string, Fn> = {};
  for (let index = 0; index < table.count; index++) {
    for (const [column, pick] of Object.entries(table.columns)) {
      out[`0.line.${table.line}_row${index + 1}_col_${column}`] = (_, info) => {
        const plan = info.form6781;
        if (plan === undefined) return undefined;
        const rows = table.rows(plan);
        if (rows.length > table.count) return overflow(table.line, table.count) as Unsupported;
        const row = rows[index];
        return row === undefined ? undefined : pick(row);
      };
    }
  }
  return out as Bindings;
}

/*
 * Line 1 (irs-6781-form-2025::sec::specific-instructions::b01): one row per
 * 1099-B (box 11) and per contract with no 1099-B, in fact order.
 */
const line1 = tableBindings<Line1Row>({
  line: "1",
  count: LINE_1_ROW_COUNT,
  rows: (plan) => plan.rows,
  columns: {
    a: (row) => row.account,
    b: (row) => line1Columns(row.amount).loss,
    c: (row) => line1Columns(row.amount).gain,
  },
});

/*
 * Line 10, Section A: columns (a) to (h) (face-part-ii::b01, line-10-column-a::b01).
 * A loss carried from 2024 alone has no price or basis: (d) and (e) print blank.
 */
const line10 = tableBindings<LossRow>({
  line: "10",
  count: LINE_10_ROW_COUNT,
  rows: (plan) => plan.partII.lossRows,
  columns: {
    a: (row) => row.description,
    b: (row) => row.dateEntered,
    c: (row) => row.dateClosed,
    d: (row) => row.grossSalesPrice,
    e: (row) => row.costOrBasis,
    f: (row) => row.loss,
    g: (row) => row.unrecognizedGain,
    h: (row) => row.recognizedLoss,
  },
});

/* Line 12, Section B: columns (a) to (f) (face-part-ii::b01). */
const line12 = tableBindings<GainRow>({
  line: "12",
  count: LINE_12_ROW_COUNT,
  rows: (plan) => plan.partII.gainRows,
  columns: {
    a: (row) => row.description,
    b: (row) => row.dateEntered,
    c: (row) => row.dateClosed,
    d: (row) => row.grossSalesPrice,
    e: (row) => row.costOrBasis,
    f: (row) => row.gain,
  },
});

/* Line 14, Part III, a memo entry (part-iii::b01): no amount goes anywhere else. */
const line14 = tableBindings<YearEndRow>({
  line: "14",
  count: LINE_14_ROW_COUNT,
  rows: (plan) => plan.yearEndRows,
  columns: {
    a: (row) => row.description,
    b: (row) => row.dateAcquired,
    c: (row) => row.fairMarketValue,
    d: (row) => row.adjustedBasis,
    e: (row) => row.unrecognizedGain,
  },
});

export const rowBindings = (): Bindings => ({ ...line1, ...line10, ...line12, ...line14 });
