/*
 * Schedule A: income or (loss) before adjustments, lines A to C and the
 * totals (irs-1118-inst-2025::sec::schedule-a::b01 and
 * ::code-aggregate-foreign-source-income::b01–b16).
 */

import type { Form1118IncomeRow } from "../../facts/index.js";
import { sumOrBlank } from "../../money.js";
import { columnTotal, dollars, type Row } from "./lines.js";

/* Column 12: "add columns 3(a) through 9 and 11" (column 10 is a code). */
const GROSS_INCOME_COLUMNS = ["3a", "3b", "4", "5", "6", "7", "8", "9", "11"];
/* Column 13(k): "add columns 13(a) through 13(h) and 13(j)" (column 13(i) is a code). */
const DEDUCTION_COLUMNS = ["13a", "13b", "13c", "13d", "13e", "13f", "13g", "13h", "13j"];
/* Lines with only a net amount, in column 17 (::code-aggregate-foreign-source-income::b02–b03). */
const NET_ONLY_CODES = new Set(["RIC", "HTKO"]);

/* The columns of a line that print as stated. */
function statedCells(row: Form1118IncomeRow): Row {
  const deductions = row.deductions ?? {};
  return {
    "1a": row.identifyingNumber,
    "1b": row.aggregateCode,
    "2": row.country,
    "3a": dollars(row.inclusions),
    "4": dollars(row.dividends),
    "5": dollars(row.interest),
    "6": dollars(row.rentsAndRoyalties),
    "7": dollars(row.sales),
    "8": dollars(row.services),
    "9": dollars(row.currencyGain),
    "10": row.currencyGainCode,
    "11": dollars(row.other),
    "13a": dollars(deductions.dividendsReceived),
    "13b": dollars(deductions.foreignDerivedIntangible),
    "13c": dollars(deductions.globalIntangible),
    "13d": dollars(deductions.rentalDepreciation),
    "13e": dollars(deductions.rentalOther),
    "13f": dollars(deductions.sales),
    "13g": dollars(deductions.services),
    "13h": dollars(deductions.currencyLoss),
    "13i": deductions.currencyLossCode,
    "13j": dollars(deductions.other),
  };
}

const sumOf = (row: Row, columns: readonly string[]) =>
  sumOrBlank(...columns.map((column) => row[column]));

/*
 * One line. Column 3(b) is the gross-up figured from Schedules C and D
 * (::code-aggregate-foreign-source-income::b06). Columns 14 and 15 print on
 * the totals line only ("only enter an amount in the totals line of column
 * 14", ::b14; the same for column 15, ::b16), so column 16 of a line is its
 * column 13(k) and column 17 is column 12 less column 16.
 */
export function scheduleALine(row: Form1118IncomeRow, grossUp: number | undefined): Row {
  const cells: Row = { ...statedCells(row), "3b": grossUp };
  cells["12"] = sumOf(cells, GROSS_INCOME_COLUMNS);
  cells["13k"] = sumOf(cells, DEDUCTION_COLUMNS);
  cells["16"] = sumOf(cells, ["13k"]);
  const netOnly = row.aggregateCode !== undefined && NET_ONLY_CODES.has(row.aggregateCode);
  cells["17"] = netOnly
    ? dollars(row.netIncome)
    : sumOrBlank(cells["12"], typeof cells["16"] === "number" ? -cells["16"] : undefined);
  return cells;
}

/* The totals line. */
const TOTAL_COLUMNS = [...GROSS_INCOME_COLUMNS, "12", ...DEDUCTION_COLUMNS, "13k"];

/*
 * DECISION (2026-11-29, by the author, 1118-4): the totals line of column 17
 * adds column 17 of lines A to C and subtracts the totals of columns 14 and
 * 15. The face says "subtract column 16 from column 12"
 * (irs-1118-face-2025::sec::face-header::b03), but a RIC line and a
 * high-tax kick-out line "report the total in column 17" and nothing in
 * columns 3 to 16 (irs-1118-inst-2025::sec::code-aggregate-foreign-source-income::b02,
 * ::b03), and Part II line 7 takes "the 'Totals' line of column 17". Both
 * texts give the same total when no such line is on the form; with one, only
 * this reading carries its amount to line 7.
 */
export function scheduleATotals(
  lines: readonly Row[],
  apportionedDeductions: number | undefined,
  netOperatingLoss: number | undefined,
): Row {
  const totals: Row = {};
  for (const column of TOTAL_COLUMNS) totals[column] = columnTotal(lines, column);
  totals["14"] = dollars(apportionedDeductions);
  totals["15"] = dollars(netOperatingLoss);
  totals["16"] = sumOf(totals, ["13k", "14", "15"]);
  const below = sumOf(totals, ["14", "15"]);
  totals["17"] = sumOrBlank(columnTotal(lines, "17"), below === undefined ? undefined : -below);
  return totals;
}
