/*
 * Schedule B, Parts I and II (the taxes of one category and its limitation),
 * and Schedule G (the reductions Part II line 3 takes).
 */

import type {
  Form1118FilerValue,
  Form1118Reductions,
  Form1118RowTaxes,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";
import { printedDate } from "../4797/dates.js";
import {
  columnTotal,
  decimalText,
  dollars,
  limitationFraction,
  type Cell,
  type Row,
} from "./lines.js";

/* Columns 2(a) and 2(c) to 2(i) as the filer states them. */
const STATED_TAX_COLUMNS: ReadonlyArray<[string, keyof Form1118RowTaxes]> = [
  ["2a", "dividends"],
  ["2c", "branchRemittances"],
  ["2d", "interest"],
  ["2e", "rentsAndRoyalties"],
  ["2f", "otherWithheld"],
  ["2g", "sales"],
  ["2h", "services"],
  ["2i", "other"],
];
/* Column 2(j): "add columns 2(a) through 2(i)" (column 2(b)(2) is a code). */
const PAID_COLUMNS = ["2a", "2b1", "2c", "2d", "2e", "2f", "2g", "2h", "2i"];

/* What Schedules C, D and E give one line of Part I. */
export interface LinkedTaxes {
  /* Column 2(b)(1): Schedule E, Part I, column 14 of the same identifying number. */
  ptepWithholding: number | undefined;
  /* Column 2(b)(2): the PTEP group of those Schedule E lines, or a gap when they name more than one. */
  ptepGroup: Cell;
  /* Column 3: Schedule C column 10, Schedule E column 11 and, on the "951A" line, Schedule D column 4. */
  deemedPaid: number | undefined;
}

/*
 * One Part I line. Column 1: "If a credit for taxes accrued is claimed, show
 * both the date accrued and the date paid" (irs-1118-inst-2025::sec::schedule-b::b03);
 * on the paid method only the date paid applies.
 */
export function partILine(
  taxes: Form1118RowTaxes | undefined,
  method: Form1118FilerValue["method"],
  linked: LinkedTaxes,
): Row {
  const stated = taxes ?? {};
  const row: Row = {
    date_paid: stated.datePaid === undefined ? undefined : printedDate(stated.datePaid),
    date_accrued:
      method === "accrued" && stated.dateAccrued !== undefined
        ? printedDate(stated.dateAccrued)
        : undefined,
    "2b1": linked.ptepWithholding,
    "2b2": linked.ptepGroup,
    "3": linked.deemedPaid,
  };
  for (const [column, key] of STATED_TAX_COLUMNS)
    row[column] = dollars(stated[key] as number | undefined);
  row["2j"] = sumOrBlank(...PAID_COLUMNS.map((column) => row[column]));
  return row;
}

/* The totals line of Part I: every amount column; column 2(b)(2) holds a code and has no total. */
export function partITotals(lines: readonly Row[]): Row {
  const totals: Row = {};
  for (const column of [...PAID_COLUMNS, "2j", "3"]) totals[column] = columnTotal(lines, column);
  return totals;
}

/* Schedule G, Part I (irs-1118-inst-2025::sec::schedule-g::b01–b03). Lines F and H come from Schedule E. */
export function scheduleGLines(
  reductions: Form1118Reductions | undefined,
  scheduleETotals: Row | undefined,
): Row {
  const stated = reductions ?? {};
  const fromE = (columns: string[]) =>
    sumOrBlank(...columns.map((column) => scheduleETotals?.[column]));
  const lines: Row = {
    A: dollars(stated.section901e),
    B: dollars(stated.foreignOilAndGas),
    C: dollars(stated.boycott),
    D: dollars(stated.section6038c),
    E: dollars(stated.section909Suspended),
    // Line F: "should correspond to the total amounts reported from Schedule E, Part I, columns 12 and 15" (::b02).
    F: fromE(["12", "15"]),
    G: dollars(stated.section245A),
    // Line H: "should correspond to the total amounts reported from Schedule E, Part I, columns 13 and 16" (::b03).
    H: fromE(["13", "16"]),
    I: dollars(stated.other),
  };
  lines.total = sumOrBlank(...Object.values(lines));
  lines.J = stated.disqualified901m === true;
  lines.K = stated.disqualified901jkl === true;
  return lines;
}

/* The stated lines of Part II for one category. */
export interface PartIIInputs {
  releasedSuspendedTaxes?: number;
  highTaxKickout?: number;
  carryover?: number;
  scheduleJIncome?: number;
  limitationIncrease?: number;
}

export interface PartIIFigures {
  taxesPaid: number | undefined;
  deemedPaid: number | undefined;
  reductions: number | undefined;
  /* Schedule A, column 17, totals line. */
  foreignIncome: number | undefined;
  /* Schedule H, Part II line 4 plus Part III line 3. */
  section245AExpenses: number | undefined;
}

/*
 * Part II (irs-1118-face-2025::sec::face-part-ii::b01, ::b02; irs-1118-inst-2025::sec::line-1b::b01
 * to ::line-12::b01). Line 14 is "the smaller of line 6 or line 13", and a
 * credit is never below 0 (QUESTIONS.md).
 */
export function partIILines(
  stated: PartIIInputs,
  figures: PartIIFigures,
  filer: Form1118FilerValue,
): Row {
  const line1a = roundDollars(sum(figures.taxesPaid));
  const line1b = dollars(stated.releasedSuspendedTaxes);
  const line2 = roundDollars(sum(figures.deemedPaid));
  const line3 = figures.reductions;
  const line4 = dollars(stated.highTaxKickout);
  const line5 = dollars(stated.carryover);
  const line6 = line1a + sum(line1b) + line2 - sum(line3) + sum(line4) + sum(line5);
  // Line 7: Schedule J, Part I, line 11, when Schedule J is required; else the totals line of Schedule A, column 17 (::line-7::b01).
  const line7 = dollars(stated.scheduleJIncome) ?? roundDollars(sum(figures.foreignIncome));
  const line8a = roundDollars(filer.taxableIncome);
  // Line 8b: the Schedule H expenses of section 245A dividends go in "as a negative amount" (irs-1118-face-2025::sec::face-part-ii-5::b01; ::line-8b::b01).
  const line8b = sumOrBlank(
    dollars(filer.taxableIncomeAdjustments),
    figures.section245AExpenses === undefined ? undefined : -figures.section245AExpenses,
  );
  const line8c = line8a - sum(line8b);
  const fraction = limitationFraction(line7, line8c);
  const line10 = roundDollars(filer.usIncomeTax);
  const line11 = roundDollars(fraction.value * line10);
  const line12 = dollars(stated.limitationIncrease);
  const line13 = line11 + sum(line12);
  return {
    "1a": line1a,
    "1b": line1b,
    "2": line2,
    "3": line3,
    "4": line4,
    "5": line5,
    "6": line6,
    "7": line7,
    "8a": line8a,
    "8b": line8b,
    "8c": line8c,
    "9": decimalText(fraction.value, fraction.places),
    "10": line10,
    "11": line11,
    "12": line12,
    "13": line13,
    "14": atLeast(0, Math.min(line6, line13)),
  };
}
