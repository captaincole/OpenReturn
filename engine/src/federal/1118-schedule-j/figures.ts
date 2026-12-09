/*
 * Schedule J (Form 1118) from the facts: Part I line 1 from Form 1118's own
 * computation, the rest from the Schedule J fact. Every cell, or the reason
 * the schedule cannot be computed.
 */

import type {
  Form1118ScheduleJAmounts as Amounts,
  Form1118ScheduleJColumn as Column,
  Form1118CategoryFact,
  Form1118FilerValue,
  Form1118ScheduleHValue,
  Form1118ScheduleJValue,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { form1118Figures } from "../1118/figures.js";
import { COLUMN_OF_CODE, amountCells, labelCells, otherIncomeLabel, type Cells } from "./cells.js";
import { DEFAULT_RECAPTURE_PERCENTAGE, type Line } from "./lines.js";
import { scheduleJLines, type ScheduleJLines } from "./parts.js";

export interface ScheduleJFigures {
  cells: Cells;
  /* Part I line 11 of each Form 1118 category fact, by its key: Form 1118, Schedule B, Part II, line 7. */
  numerators: Record<string, number>;
  /* Why every amount is unsupported. */
  gap?: string;
  lines?: ScheduleJLines;
}

/* Form 1118, Schedule A, totals of column 17 (the catalog's short id). */
const SCHEDULE_A_TOTAL = "0.sched_a.total_col_17";

const EXPANDED =
  'More than one Form 1118 category takes the same column of Schedule J. Two "other income" categories need a column each, as a computer-generated schedule (irs-1118-schj-inst-2025::sec::computer-generated-schedule::b01), which the engine does not print.';
const DISPOSITION =
  "A disposition under section 904(f)(3) brings special ordering rules to Schedule J (Regulations sections 1.904(f)-2(d)(4) and 1.904(g)-3(i) and (j), irs-1118-schj-inst-2025::sec::line-7::b03), which the engine does not apply.";
const MIXED_ELECTION =
  "The section 904(g)(5) election raises the 50% limit only for a pre-2018 unused overall domestic loss (irs-1118-schj-inst-2025::sec::line-10::b02); the instructions give no rule for an account that also holds later losses.";
const copyGap = (key: string, gap: string) =>
  `Part I line 1 takes Form 1118 Schedule A of category ${key}, which the engine cannot compute: ${gap}`;

/* The column of each category, or the gap when two categories share one. */
function columnsOf(categories: readonly Form1118CategoryFact[]): Map<string, Column> | string {
  const columns = new Map<string, Column>();
  for (const { key, value } of categories) {
    const column = COLUMN_OF_CODE[value.code];
    if ([...columns.values()].includes(column)) return EXPANDED;
    columns.set(key, column);
  }
  return columns;
}

/*
 * Line 1: "For columns (i) through (v), enter in each applicable column, the
 * income or (loss) from column 18 of the corresponding Schedule A for that
 * separate category. In column (vi), enter an amount equal to the income or
 * (loss) from Schedule B, Part II, line 8c, minus the aggregate income or
 * (loss) entered in the other columns of this line 1"
 * (irs-1118-schj-inst-2025::sec::line-1::b01). Column 18 is the 2025
 * Schedule A's column 17, "Total Income or (Loss) Before Adjustments"
 * (QUESTIONS.md). Line 8c is the same on every copy.
 */
/*
 * Whether Form 1118's current-year Schedule A column 17 totals or U.S.-source
 * taxable income (line 8c minus foreign totals) show a current-year separate
 * limitation loss, overall foreign loss, or overall domestic loss requiring
 * Schedule J (irs-1118-inst-2025::sec::line-7::b01; IRC sections 904(f)(5)(B),
 * 904(f)(5)(D)).
 */
export function hasCurrentYearLoss(
  filer: Form1118FilerValue,
  categories: readonly Form1118CategoryFact[],
  scheduleH: Form1118ScheduleHValue | undefined,
  electsCredit = filer.electsCredit !== false,
): boolean {
  const figures = form1118Figures(filer, categories, scheduleH, undefined, { electsCredit });
  let foreignSum = 0;
  for (const copy of figures.copies) {
    if (copy.gap !== undefined) continue;
    const col17 = roundDollars(sum(copy.cells[SCHEDULE_A_TOTAL]));
    if (col17 < 0) return true;
    foreignSum += col17;
  }
  const us = (figures.adjustedTaxableIncome ?? 0) - foreignSum;
  return us < 0;
}

function line1Of(
  filer: Form1118FilerValue,
  categories: readonly Form1118CategoryFact[],
  scheduleH: Form1118ScheduleHValue | undefined,
  columns: Map<string, Column>,
  electsCredit = filer.electsCredit !== false,
): Line | string {
  const figures = form1118Figures(filer, categories, scheduleH, undefined, { electsCredit });
  const amounts: Amounts = {};
  for (const copy of figures.copies) {
    if (copy.gap !== undefined) return copyGap(copy.key, copy.gap);
    amounts[columns.get(copy.key) as Column] = roundDollars(sum(copy.cells[SCHEDULE_A_TOTAL]));
  }
  const line8c = figures.adjustedTaxableIncome ?? 0;
  return { columns: amounts, us: line8c - sum(...Object.values(amounts)) };
}

/* The schedule's gap from its own answers, if any. */
function answerGap(answers: Form1118ScheduleJValue): string | undefined {
  if (answers.section904f3Disposition === true) return DISPOSITION;
  const election = answers.electedDomesticLossRecapture;
  if (election !== undefined && !election.onlyPre2018Losses) return MIXED_ELECTION;
  return undefined;
}

/* The header: the tax year, the name and the number of the corporation (Form 1118's filer). */
function headerCells(filer: Form1118FilerValue): Cells {
  const fiscal = filer.fiscalYear;
  return {
    "0.header.calendar_year": fiscal === undefined ? "25" : undefined,
    "0.header.tax_year_beginning":
      fiscal && `${fiscal.beginning.slice(5, 7)}/${fiscal.beginning.slice(8, 10)}`,
    "0.header.tax_year_beginning_year": fiscal && fiscal.beginning.slice(2, 4),
    "0.header.tax_year_ending":
      fiscal && `${fiscal.ending.slice(5, 7)}/${fiscal.ending.slice(8, 10)}`,
    "0.header.tax_year_ending_year": fiscal && fiscal.ending.slice(2, 4),
    "0.header.name_of_corporation": filer.name.trim(),
    "0.header.employer_identification_number": filer.identifyingNumber.trim(),
  };
}

/* The label of column (v), from the category that takes it. */
function otherLabel(
  categories: readonly Form1118CategoryFact[],
  answers: Form1118ScheduleJValue,
): [string, string] | undefined {
  const other = categories.find(({ value }) => COLUMN_OF_CODE[value.code] === "other")?.value;
  if (other === undefined) return undefined;
  const country = answers.otherCategoryCountryName?.trim() || (other.country ?? "").trim();
  return otherIncomeLabel(other.code, country);
}

/*
 * The link Form 1118 reads: Part I line 11 of one category, "Enter each result
 * here and on Schedule B, Part II, line 7, of corresponding Form 1118"
 * (irs-1118-schj-face-2025::sec::face-part-i::b02). Undefined when Schedule J
 * does not file, waits or cannot be computed (QUESTIONS.md, Links to join).
 */
export function scheduleJNumeratorOf(
  figures: ScheduleJFigures | undefined,
  categoryKey: string,
): number | undefined {
  if (figures === undefined || figures.gap !== undefined) return undefined;
  return figures.numerators[categoryKey];
}

export function scheduleJFigures(
  filer: Form1118FilerValue,
  categories: readonly Form1118CategoryFact[],
  scheduleH: Form1118ScheduleHValue | undefined,
  answers: Form1118ScheduleJValue,
  electsCredit = filer.electsCredit !== false,
): ScheduleJFigures {
  const header = headerCells(filer);
  const columns = columnsOf(categories);
  if (typeof columns === "string") return { cells: header, numerators: {}, gap: columns };
  const line1 = line1Of(filer, categories, scheduleH, columns, electsCredit);
  const gap = typeof line1 === "string" ? line1 : answerGap(answers);
  if (gap !== undefined || typeof line1 === "string") return { cells: header, numerators: {}, gap };
  const lines = scheduleJLines({
    line1,
    priorBalances: answers.priorRecharacterizationBalances ?? {},
    foreignLossAccounts: answers.overallForeignLossAccounts ?? {},
    domesticLossAccounts: answers.overallDomesticLossAccounts ?? {},
    foreignLossPercentage:
      answers.electedForeignLossRecapturePercentage ?? DEFAULT_RECAPTURE_PERCENTAGE,
    domesticLossPercentage:
      answers.electedDomesticLossRecapture?.percentage ?? DEFAULT_RECAPTURE_PERCENTAGE,
  });
  const amounts = amountCells(lines);
  const label = otherLabel(categories, answers);
  const numerators = Object.fromEntries(
    [...columns].map(([key, column]) => [key, lines.line11[column] ?? 0]),
  );
  return {
    cells: { ...header, ...amounts, ...(label && labelCells(label, amounts)) },
    numerators,
    lines,
  };
}
