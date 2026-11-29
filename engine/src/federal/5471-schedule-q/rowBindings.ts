/*
 * Every cell of lines 1 to 5, made from the layout tables (layout.ts): one
 * function per kind of row. The values are lines.ts's; a row the schedule
 * does not have is blank.
 */

import { unsupported } from "../../types.js";
import { overflowGap } from "../5471/copy.js";
import { checked, fromSchedule, type Bindings, type Fn } from "./copy.js";
import {
  ROW_SHAPES,
  UNIT_LINES,
  UNIT_ROWS_PRINTED,
  fieldKey,
  totalRowKind,
  unitRowKind,
  type SingleLine,
  type UnitLine,
} from "./layout.js";
import type { ComputedRow, ComputedUnit, ScheduleQComputed } from "./lines.js";

type RowPick = (schedule: ScheduleQComputed) => ComputedRow | undefined;

/* The amount cells and columns (xi) and (xvi) of one row. */
function amountBindings(
  out: Bindings,
  key: (column: string) => string,
  amounts: readonly string[],
  pick: (schedule: ScheduleQComputed) => ComputedRow | undefined | ReturnType<typeof overflowGap>,
): void {
  const cell = (read: (row: ComputedRow) => unknown): Fn =>
    fromSchedule((schedule) => {
      const row = pick(schedule);
      if (row === undefined || "unsupported" in row) return row;
      return read(row);
    });
  for (const column of amounts) {
    out[key(column)] = cell((row) => row.cells[column as keyof ComputedRow["cells"]]);
  }
  out[key("xi")] = cell((row) => row.netIncome);
  out[key("xvi")] = cell((row) => row.netIncomeAfterLossAllocation);
}

/* A total row of lines 1a to 1j, 3, 4 and 5 (lines.ts computeScheduleQ). */
function totalRowBindings(out: Bindings, line: UnitLine | "5"): void {
  const amounts = ROW_SHAPES[totalRowKind(line)].amounts;
  const pick: RowPick = (schedule) => schedule.totals[line];
  amountBindings(out, (column) => fieldKey(line, undefined, column), amounts, pick);
}

/*
 * Column (i) of a single row. On a TOTAL Schedule Q a row can add amounts of
 * two countries; the form has one code cell, so the cell names the gap.
 */
function countryCodeOf(codes: readonly string[], line: SingleLine) {
  if (codes.length <= 1) return codes[0];
  return unsupported(
    `Line ${line} adds amounts of ${codes.length} countries (${codes.join(", ")}); its one country code cell cannot name them all.`,
  );
}

/* Lines 1k, 1l, 1m and 2: one row each, with a country code (::line-1-5::b06; ::line-2-4::b01). */
function singleRowBindings(out: Bindings, line: SingleLine): void {
  const amounts = ROW_SHAPES[totalRowKind(line)].amounts;
  amountBindings(
    out,
    (column) => fieldKey(line, undefined, column),
    amounts,
    (schedule) => schedule.singles[line],
  );
  out[fieldKey(line, undefined, "i")] = fromSchedule((schedule) => {
    const row = schedule.singles[line];
    return row === undefined ? undefined : countryCodeOf(row.countryCodes, line);
  });
}

/*
 * A unit row (1) or (2). The form prints two; with more units the totals add
 * them all and row (2) names the gap: "add to pages 1 to 4, as appropriate,
 * new lines (3), (4), (5), etc." (irs-5471-inst-2025::sec::computer-generated-schedule-q::b01),
 * which the engine does not write.
 */
function unitOf(schedule: ScheduleQComputed, line: UnitLine, row: number) {
  const units = schedule.units[line];
  if (row === UNIT_ROWS_PRINTED && units.length > UNIT_ROWS_PRINTED) {
    return overflowGap(`units under line ${line}`, units.length, UNIT_ROWS_PRINTED);
  }
  return units[row - 1];
}

function unitRowBindings(out: Bindings, line: UnitLine, row: number): void {
  const shape = ROW_SHAPES[unitRowKind(line)];
  const key = (column: string) => fieldKey(line, row, column);
  const pick = (schedule: ScheduleQComputed) => unitOf(schedule, line, row);
  amountBindings(out, key, shape.amounts, pick);
  const text = (read: (unit: ComputedUnit) => unknown): Fn =>
    fromSchedule((schedule) => {
      const unit = pick(schedule);
      return unit === undefined || "unsupported" in unit ? unit : read(unit);
    });
  out[key("unit_name")] = text((unit) => unit.unitName);
  out[key("i")] = text((unit) => unit.countryCode);
  // Column (xiv): "Check the box in column (xiv) of the line corresponding to any item of income with respect to which the subpart F high-tax exception applies" (::line-4-6::b08).
  if (shape.highTaxBox) out[key("xiv")] = text((unit) => checked(unit.highTax));
}

function linesBindings(): Bindings {
  const out: Bindings = {};
  for (const line of UNIT_LINES) {
    totalRowBindings(out, line);
    for (let row = 1; row <= UNIT_ROWS_PRINTED; row++) unitRowBindings(out, line, row);
  }
  for (const line of ["1k", "1l", "1m", "2"] as const) singleRowBindings(out, line);
  totalRowBindings(out, "5");
  return out;
}

export const rowBindings: Bindings = linesBindings();
