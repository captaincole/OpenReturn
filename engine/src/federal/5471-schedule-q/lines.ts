/*
 * Schedule Q's own arithmetic, pure. Each stated amount is rounded to whole
 * units of the functional currency before it adds (AGENTS.md, whole-dollar
 * rounding), so a total is the sum of printed cells.
 *
 * - Column (xi): "Net Income (column (ii) less columns (iii) through (x))";
 *   column (xvi): "Net Income After Loss Allocation (column (xi) minus column
 *   (xv))" (irs-5471-schq-face-2025::sec::face-page-2::b01). Every row.
 * - Lines 1a to 1j: "enter the total for each column by adding the amounts on
 *   lines (1), (2), etc., excluding from such total any amounts reported with
 *   respect to income excluded from subpart F income under the high-tax
 *   exception" (irs-5471-inst-2025::sec::line-1-5::b04).
 * - Line 3: the tested units, less those under the GILTI high-tax exclusion
 *   (::line-3-5::b01).
 * - Line 4: "Enter the sum of the amounts reported on lines 4(1), 4(2), etc.,
 *   plus the sum of amounts excluded from subpart F income under the subpart F
 *   high-tax exception and tested income under the GILTI high-tax exclusion"
 *   (::line-4-6::b01, b02). Line 4 prints no column (xii): "foreign tax on
 *   residual amounts is not creditable" (::line-4-6::b03).
 * - Line 5: the total of every line above it, line 2 included (layout.ts
 *   LINES_IN_TOTAL, decision 5471-schedule-q-2).
 */

import type { ScheduleQStated } from "../../facts/index.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";
import {
  COLUMN_OF_AMOUNT,
  DEDUCTION_COLUMNS,
  LINES_IN_TOTAL,
  ROW_SHAPES,
  SINGLE_ROW_LINES,
  SUBPART_F_GROUP_LINES,
  SUBPART_F_LINES,
  UNIT_LINES,
  totalRowKind,
  unitRowKind,
  type AmountColumn,
  type RowKind,
  type SingleLine,
  type StatedAmountName,
  type UnitLine,
} from "./layout.js";

/* One row's stated cells, rounded; a cell with no amount is absent. */
export type Cells = Partial<Record<AmountColumn, number>>;

export interface UnitCells {
  unitName: string;
  countryCode?: string;
  /* Column (xiv) checked: the subpart F high-tax exception, or the GILTI high-tax exclusion on line 3. */
  highTax: boolean;
  cells: Cells;
}

export interface SingleCells {
  /* Column (i): each distinct country code of the row (two or more only on a TOTAL Schedule Q). */
  countryCodes: string[];
  cells: Cells;
}

/* One Schedule Q's stated rows, before any total. */
export interface ScheduleQCells {
  units: Record<UnitLine, UnitCells[]>;
  singles: Partial<Record<SingleLine, SingleCells>>;
}

export interface ComputedRow {
  cells: Cells;
  netIncome: number; // column (xi)
  netIncomeAfterLossAllocation: number; // column (xvi)
}

export type ComputedUnit = ComputedRow & Omit<UnitCells, "cells">;
export type ComputedSingle = ComputedRow & Omit<SingleCells, "cells">;

/* Every cell of one Schedule Q. */
export interface ScheduleQComputed {
  units: Record<UnitLine, ComputedUnit[]>;
  /* The total rows of lines 1a to 1j, 3, 4 and 5; a line with no unit has none (line 5 always has one). */
  totals: Partial<Record<UnitLine | "5", ComputedRow>>;
  singles: Partial<Record<SingleLine, ComputedSingle>>;
}

/*
 * DECISION (2026-11-29, by the author, 5471-schedule-q-3): each unit row
 * rounds before a total adds it. Form 1040 instructions: "include cents when
 * adding the amounts and round off only the total"
 * (irs-1040-inst-2025::sec::rounding-off-to-whole::b01). Form 5471
 * instructions: "enter the total for each column by adding the amounts on
 * lines (1), (2), etc." (irs-5471-inst-2025::sec::line-1-5::b04). The engine
 * follows the second: the form's own instructions define the total as the sum
 * of the printed unit rows, so a printed total adds across its rows.
 */
/* The stated amounts of one row in the columns its kind prints, rounded. */
export function cellsOf(row: Partial<Record<StatedAmountName, number>>, kind: RowKind): Cells {
  const printed = ROW_SHAPES[kind].amounts;
  const cells: Cells = {};
  for (const [name, column] of Object.entries(COLUMN_OF_AMOUNT)) {
    const amount = roundDollars(row[name as StatedAmountName]);
    if (amount !== undefined && printed.includes(column)) cells[column] = amount;
  }
  return cells;
}

/* Column (xi): column (ii) less columns (iii) through (x). */
export function netIncome(cells: Cells): number {
  return sum(cells.ii) - sum(...DEDUCTION_COLUMNS.map((column) => cells[column]));
}

/* Columns (xi) and (xvi) of a row. */
export function computedRow(cells: Cells): ComputedRow {
  const net = netIncome(cells);
  return { cells, netIncome: net, netIncomeAfterLossAllocation: net - sum(cells.xv) };
}

/* The rows added cell by cell in the columns of a kind of row; a column no row fills stays blank. */
export function addCells(rows: readonly Cells[], kind: RowKind): Cells {
  const cells: Cells = {};
  for (const column of ROW_SHAPES[kind].amounts) {
    const total = sumOrBlank(...rows.map((row) => row[column]));
    if (total !== undefined) cells[column] = total;
  }
  return cells;
}

const noUnits = (): Record<UnitLine, UnitCells[]> =>
  Object.fromEntries(UNIT_LINES.map((line) => [line, []])) as unknown as Record<
    UnitLine,
    UnitCells[]
  >;

const codesOf = (code: string | undefined) => (code === undefined || code === "" ? [] : [code]);

/*
 * One stated Schedule Q as cells. Line 1m, column (i): "If code 901j is
 * entered on line A, enter on line 1m, column (i), the country code for the
 * sanctioned country" (irs-5471-inst-2025::sec::codes-for-categories-of-income::b01).
 */
export function statedCells(stated: ScheduleQStated): ScheduleQCells {
  const units = noUnits();
  for (const { line, group } of SUBPART_F_GROUP_LINES) {
    units[line] = (stated.subpartFUnits?.[group] ?? []).map((unit) => ({
      unitName: unit.unitName,
      countryCode: unit.countryCode,
      highTax: unit.highTaxException === true,
      cells: cellsOf(unit, unitRowKind(line)),
    }));
  }
  units["3"] = (stated.testedUnits ?? []).map((unit) => ({
    unitName: unit.unitName,
    countryCode: unit.countryCode,
    highTax: unit.highTaxExclusion === true,
    cells: cellsOf(unit, "testedUnit"),
  }));
  units["4"] = (stated.residualUnits ?? []).map((unit) => ({
    unitName: unit.unitName,
    countryCode: unit.countryCode,
    highTax: false,
    cells: cellsOf(unit, "residualUnit"),
  }));
  const singles: ScheduleQCells["singles"] = {};
  for (const { line, entry } of SINGLE_ROW_LINES) {
    const row = stated[entry];
    if (row === undefined) continue;
    const sanctioned =
      line === "1m" && stated.categoryCode === "901j"
        ? stated.sanctionedCountryCode?.trim() || undefined
        : undefined;
    const rowCode = row.countryCode?.trim() || undefined;
    const countryCodes =
      sanctioned !== undefined && rowCode !== undefined && rowCode !== sanctioned
        ? [sanctioned, rowCode]
        : codesOf(rowCode ?? sanctioned);
    singles[line] = {
      countryCodes,
      cells: cellsOf(row, "single"),
    };
  }
  const recaptured = stated.recapturedSubpartFIncome;
  if (recaptured !== undefined) {
    singles["2"] = {
      countryCodes: codesOf(recaptured.countryCode),
      cells: cellsOf(recaptured, "recaptured"),
    };
  }
  return { units, singles };
}

const unitIdentity = (unit: UnitCells) =>
  JSON.stringify([unit.unitName, unit.countryCode ?? "", unit.highTax]);

/* The same unit, with the same country code and box, on several Schedules Q: one row with each cell added. */
function mergeUnits(units: readonly UnitCells[], kind: RowKind): UnitCells[] {
  const byIdentity = new Map<string, UnitCells[]>();
  for (const unit of units) {
    const identity = unitIdentity(unit);
    byIdentity.set(identity, [...(byIdentity.get(identity) ?? []), unit]);
  }
  return [...byIdentity.values()].map((same) => ({
    ...same[0]!,
    cells: addCells(
      same.map((unit) => unit.cells),
      kind,
    ),
  }));
}

function mergeSingle(rows: readonly SingleCells[], line: SingleLine): SingleCells {
  return {
    countryCodes: [...new Set(rows.flatMap((row) => row.countryCodes))],
    cells: addCells(
      rows.map((row) => row.cells),
      totalRowKind(line),
    ),
  };
}

/*
 * The Schedule Q with code "TOTAL", "that aggregates all amounts listed for
 * each line and column in all other Schedules Q"
 * (irs-5471-inst-2025::sec::codes-for-categories-of-income::b01).
 */
export function mergeCells(schedules: readonly ScheduleQCells[]): ScheduleQCells {
  const units = noUnits();
  for (const line of UNIT_LINES) {
    units[line] = mergeUnits(
      schedules.flatMap((schedule) => schedule.units[line]),
      unitRowKind(line),
    );
  }
  const singles: ScheduleQCells["singles"] = {};
  for (const line of ["1k", "1l", "1m", "2"] as const) {
    const rows = schedules.flatMap((schedule) => schedule.singles[line] ?? []);
    if (rows.length > 0) singles[line] = mergeSingle(rows, line);
  }
  return { units, singles };
}

/* The units a line's total adds: those without the high-tax box (::line-1-5::b04; ::line-3-5::b01). */
const unitsInTotal = (units: readonly UnitCells[]) => units.filter((unit) => !unit.highTax);

/* Line 4: its own units, plus every unit of lines 1a to 1j and 3 with the high-tax box (::line-4-6::b01, b02). */
function residualTotalRows(cells: ScheduleQCells): Cells[] {
  const moved = [...SUBPART_F_LINES, "3" as const].flatMap((line) =>
    cells.units[line].filter((unit) => unit.highTax),
  );
  return [...cells.units["4"], ...moved].map((unit) => unit.cells);
}

/* The total row of a line with units; none while the line has no unit to add or to move. */
function unitLineTotal(cells: ScheduleQCells, line: UnitLine): ComputedRow | undefined {
  if (line === "4") {
    const rows = residualTotalRows(cells);
    return rows.length === 0 ? undefined : computedRow(addCells(rows, "residualTotal"));
  }
  const units = cells.units[line];
  if (units.length === 0) return undefined;
  const added = unitsInTotal(units).map((unit) => unit.cells);
  return computedRow(addCells(added, totalRowKind(line)));
}

/* Every cell of one Schedule Q from its rows. */
export function computeScheduleQ(cells: ScheduleQCells): ScheduleQComputed {
  const units = noUnits() as unknown as Record<UnitLine, ComputedUnit[]>;
  const totals: ScheduleQComputed["totals"] = {};
  for (const line of UNIT_LINES) {
    units[line] = cells.units[line].map((unit) => ({ ...unit, ...computedRow(unit.cells) }));
    const total = unitLineTotal(cells, line);
    if (total !== undefined) totals[line] = total;
  }
  const singles: ScheduleQComputed["singles"] = {};
  for (const [line, single] of Object.entries(cells.singles)) {
    singles[line as SingleLine] = { ...single, ...computedRow(single.cells) };
  }
  const rowOf = (line: (typeof LINES_IN_TOTAL)[number]) =>
    line === "1k" || line === "1l" || line === "1m" || line === "2"
      ? singles[line]?.cells
      : totals[line as UnitLine]?.cells;
  const above = LINES_IN_TOTAL.map(rowOf).filter((row): row is Cells => row !== undefined);
  totals["5"] = computedRow(addCells(above, "total"));
  return { units, totals, singles };
}
