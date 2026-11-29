/*
 * Every copy of Schedule K (Form 1118): one for each separate category that
 * has one (resolveInfo.ts), laid out as the catalog's short field ids. Lines
 * 1 to 3 come from the filer's carryover history; lines 4 to 8 also need
 * the category's Form 1118, Schedule B, Part II (its current year taxes and
 * its credit limitation), read from Form 1118's own figures.
 */

import type {
  Form1118CategoryFact,
  Form1118FilerValue,
  Form1118ScheduleKValue,
  Form1118ScheduleKYearAmount,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { PART_II_IDS } from "../1118/cells.js";
import type { CopyFigures } from "../1118/copy.js";
import {
  OTHER_ADJUSTMENT_LINES,
  reconcile,
  type ByPrecedingYear,
  type ColumnAmounts,
} from "./lines.js";

export type Cell = number | string | undefined | Unsupported;
export type Cells = Record<string, Cell>;

export interface ScheduleKCopy {
  /* The Form 1118 category fact: corporate_ftc.category.<slug>. */
  categoryKey: string;
  cells: Cells;
  /* Line 3, column (xiv): the amount Form 1118, Schedule B, Part II, line 5 takes. */
  adjustedCarryover: number | undefined;
  /* Why every line but the header is unsupported. */
  gap?: string;
}

/* Columns (i) to (vii) print on page 1, (viii) to (xiv) on page 2. */
const PAGE_1_COLUMNS = new Set(["i", "ii", "iii", "iv", "v", "vi", "vii"]);
/* Lines 4 to 8 need the category's Form 1118, Schedule B, Part II. */
const LINES_FROM_FORM_1118 = new Set(["4", "5", "6", "7", "8"]);
const CALENDAR_YEAR = "25";
const EIN_PREFIX_DIGITS = 2;
const EIN_DIGITS = 9;

const cellId = (line: string, column: string) =>
  `${PAGE_1_COLUMNS.has(column) ? 0 : 1}.line.${line}_col_${column}`;

/* "MM/DD" and "YY" of a "YYYY-MM-DD" date. */
const monthDay = (date: string) => `${date.slice(5, 7)}/${date.slice(8, 10)}`;
const twoDigitYear = (date: string) => date.slice(2, 4);

const isDigits = (text: string) => text !== "" && [...text].every((ch) => ch >= "0" && ch <= "9");

/* The two boxes of "Employer identification number": "12-3456789" or "123456789"; anything else is a gap. */
function einCells(identifyingNumber: string): Cells {
  const text = identifyingNumber.trim();
  const parts = text.split("-");
  const digits = parts.join("");
  const einShape =
    isDigits(digits) &&
    digits.length === EIN_DIGITS &&
    (parts.length === 1 || (parts.length === 2 && parts[0].length === EIN_PREFIX_DIGITS));
  if (!einShape) {
    const gap = unsupported(
      "The identifying number is not an employer identification number (two digits, then seven), and the form has only the two boxes of one.",
    );
    return { "0.header.ein_prefix": gap, "0.header.ein_suffix": gap };
  }
  return {
    "0.header.ein_prefix": digits.slice(0, EIN_PREFIX_DIGITS),
    "0.header.ein_suffix": digits.slice(EIN_PREFIX_DIGITS),
  };
}

/*
 * The header and lines a to c: "enter the same separate category code as that
 * shown on the Form 1118 to which this Schedule K is attached", and "on line
 * b or line c, enter the same country code" (irs-1118-schk-inst-2025::sec::specific-instructions::b01).
 */
function headerCells(filer: Form1118FilerValue, category: Form1118CategoryFact): Cells {
  const fiscal = filer.fiscalYear;
  const { code, country } = category.value;
  return {
    "0.header.calendar_year_20": fiscal === undefined ? CALENDAR_YEAR : undefined,
    "0.header.tax_year_beginning": fiscal && monthDay(fiscal.beginning),
    "0.header.tax_year_beginning_year": fiscal && twoDigitYear(fiscal.beginning),
    "0.header.tax_year_ending": fiscal && monthDay(fiscal.ending),
    "0.header.tax_year_ending_year": fiscal && twoDigitYear(fiscal.ending),
    "0.header.name_of_corporation": filer.name.trim(),
    ...einCells(filer.identifyingNumber),
    "0.header.a_separate_category": code,
    "0.header.b_sanctioned_country_code": code === "901j" ? country : undefined,
    "0.header.c_treaty_country_code": code.startsWith("RBT") ? country : undefined,
  };
}

const yearMap = (amounts: readonly Form1118ScheduleKYearAmount[] | undefined): ByPrecedingYear =>
  new Map((amounts ?? []).map((each) => [each.precedingYear, each.amount]));

/* What Form 1118 gives lines 4 to 8, or why it cannot: the gap is the whole reason. */
export type PartIIReading =
  | {
      currentYearTaxes: number;
      creditLimitation: number;
      /* Part II line 5, the carryover Form 1118 states (QUESTIONS.md, "Links to join"). */
      statedCarryover: number;
    }
  | { gap: string }
  | undefined;

const FORM_1118_GAP = (gap: string) =>
  `Lines 4 to 8 need Form 1118, Schedule B, Part II of this category, which is unsupported: ${gap}`;
const LINE_5_SHORT = (line5: number, line3: number) =>
  `Form 1118, Schedule B, Part II, line 5 states ${line5}, less than this schedule's line 3, column (xiv), of ${line3}, which it includes (irs-1118-schk-inst-2025::sec::line-3::b01): the credit on line 14 then uses a different carryover than lines 4 and 8 here.`;

/*
 * DECISION (2026-11-29, by the author, 1118-schedule-k-2): the current year
 * taxes are Part II lines 1a through 4 combined, line 3 taken off. Text A:
 * "current year foreign taxes available for credit (the sum of Schedule B,
 * Part II, lines 1 through 4)" (irs-1118-schk-inst-2025::sec::who-must-file::b01).
 * Text B: "3 Reductions of taxes paid, accrued, or deemed paid" and "6 Total
 * foreign taxes (combine lines 1a through 5)" (irs-1118-face-2025::sec::face-part-ii::b01),
 * which Form 1118 figures as 1a + 1b + 2 − 3 + 4 + 5. The form's arithmetic
 * wins: line 3 reduces the taxes, so a plain sum would count each reduction
 * as a tax.
 *
 * DECISION (2026-11-29, by the author, 1118-schedule-k-1): the limitation is
 * Part II line 13. Text A: "foreign tax credit limitation (Schedule B, Part
 * II, line 11)" (irs-1118-schk-inst-2025::sec::who-must-file::b01), written
 * for the 2018 Form 1118. Text B: the 2025 face, "13 Credit limitation (add
 * lines 11 and 12)" and "14 ... the smaller of line 6 or line 13"
 * (irs-1118-face-2025::sec::face-part-ii::b02). Line 13 is the limitation the
 * credit on line 14 uses, so lines 4 and 6 agree with line 14.
 */
export function partIIReading(copy: CopyFigures | undefined): PartIIReading {
  if (copy === undefined) return undefined;
  if (copy.gap !== undefined) return { gap: FORM_1118_GAP(copy.gap) };
  const line = (number: string) => copy.cells[PART_II_IDS[number]];
  const taxes = sum(line("1a"), line("1b"), line("2"), line("4")) - sum(line("3"));
  return {
    currentYearTaxes: taxes,
    creditLimitation: sum(line("13")),
    statedCarryover: sum(line("5")),
  };
}

/*
 * "The total amount in line 3, column (xiv) is the adjusted carryover amount
 * from the prior tax year. It is included on Schedule B, Part II, line 5"
 * (irs-1118-schk-inst-2025::sec::line-3::b01). Form 1118 states line 5 today
 * (QUESTIONS.md, "Links to join"), so a line 5 below line 3, column (xiv),
 * makes lines 4 to 8 a gap. A larger line 5 can hold Schedule I's carryover
 * (irs-1118-inst-2025::sec::line-5::b01), which this schedule does not see.
 */
function checkedReading(reading: PartIIReading, line3Total: number | undefined): PartIIReading {
  if (reading === undefined || "gap" in reading) return reading;
  const line3 = line3Total ?? 0;
  if (line3 <= reading.statedCarryover) return reading;
  return { gap: LINE_5_SHORT(reading.statedCarryover, line3) };
}

const NEGATIVE = (column: string) =>
  `Line 3 of column (${column}) is below 0: the adjustments on line 2 take more than the carryover of that year, and the instructions give no rule for a negative carryover.`;
const TOO_MANY = `More than ${OTHER_ADJUSTMENT_LINES.length} other adjustments: lines 2c to 2g print five, and the rest go on an attached page, which the engine does not write.`;
/*
 * Line 1 is last year's line 8. A carryover there is one the first preceding
 * year could not absorb (its line 4 uses the earliest years first, and its
 * own column (xiii) holds only excess foreign taxes), so that year had no
 * excess limitation left for this year's carryback: "that first preceding
 * tax year must be an excess limitation year" (irs-1118-schk-inst-2025::sec::line-7::b01).
 * The same check as Schedule B (Form 1116).
 */
const NO_ROOM =
  "An unused excess limitation of the first preceding tax year is stated, but line 1 carries an amount from last year's line 8, which that year could not absorb, so it had no excess limitation left (irs-1118-schk-inst-2025::sec::line-7::b01).";

/* The reconciliation of one category's answers; with no Part II reading, lines 1 to 3 are right and lines 4 to 8 are not used. */
export function reconcileStated(stated: Form1118ScheduleKValue, reading: PartIIReading) {
  const known = reading !== undefined && !("gap" in reading) ? reading : undefined;
  return reconcile({
    priorCarryovers: yearMap(stated.priorCarryovers),
    carrybackAdjustment: stated.carrybackAdjustment,
    redeterminations: yearMap(stated.redeterminations),
    otherAdjustments: (stated.otherAdjustments ?? []).map((each) => yearMap(each.amounts)),
    currentYearTaxes: known?.currentYearTaxes ?? 0,
    creditLimitation: known?.creditLimitation ?? 0,
    priorYearExcessLimitation: stated.priorYearExcessLimitation,
  });
}

/* Lines 1 to 8 as cells: every amount, the descriptions of lines 2c to 2g, and each gap. */
export function lineCells(
  stated: Form1118ScheduleKValue,
  reading: PartIIReading,
): { cells: Cells; adjustedCarryover: number | undefined; gap?: string } {
  const others = stated.otherAdjustments ?? [];
  if (others.length > OTHER_ADJUSTMENT_LINES.length) {
    return { cells: {}, adjustedCarryover: undefined, gap: TOO_MANY };
  }
  // Line 2a also shows a carryback from the first preceding year, an excess foreign taxes year.
  const carried =
    (stated.priorCarryovers ?? []).some((each) => roundDollars(each.amount) > 0) ||
    roundDollars(stated.carrybackAdjustment ?? 0) !== 0;
  if (carried && roundDollars(stated.priorYearExcessLimitation ?? 0) > 0) {
    return { cells: {}, adjustedCarryover: undefined, gap: NO_ROOM };
  }
  const { lines, negativeColumn } = reconcileStated(stated, reading);
  if (negativeColumn !== undefined) {
    return { cells: {}, adjustedCarryover: undefined, gap: NEGATIVE(negativeColumn) };
  }
  const checked = checkedReading(reading, lines["3"].xiv);
  const cells: Cells = {};
  OTHER_ADJUSTMENT_LINES.forEach((line, index) => {
    const description = others[index]?.description.trim();
    for (const page of [0, 1]) cells[`${page}.line.${line}_col_description`] = description;
  });
  for (const [line, row] of Object.entries(lines)) {
    for (const [column, amount] of Object.entries(row as ColumnAmounts)) {
      cells[cellId(line, column)] = lineValue(line, amount, checked);
    }
  }
  return { cells, adjustedCarryover: lines["3"].xiv };
}

/* One amount: lines 4 to 8 wait for Form 1118 (blank) or carry the reading's gap. */
function lineValue(line: string, amount: number | undefined, reading: PartIIReading): Cell {
  if (!LINES_FROM_FORM_1118.has(line)) return amount;
  if (reading === undefined) return undefined;
  if ("gap" in reading) return unsupported(reading.gap);
  return amount;
}

export function scheduleKCopy(
  filer: Form1118FilerValue,
  category: Form1118CategoryFact,
  stated: Form1118ScheduleKValue,
  reading: PartIIReading,
): ScheduleKCopy {
  const { cells, adjustedCarryover, gap } = lineCells(stated, reading);
  return {
    categoryKey: category.key,
    cells: { ...headerCells(filer, category), ...cells },
    adjustedCarryover,
    ...(gap === undefined ? {} : { gap }),
  };
}
