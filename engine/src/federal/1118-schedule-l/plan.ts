/*
 * Schedule L (Form 1118) as printed, from the one fact corporate_ftc.schedule_l:
 * the relation back years of Parts I and II with their payor rows, Parts III
 * and IV (one row for each relation back year), and Part V (one row for each
 * contested tax). Rows are data; each part has one function.
 *
 * A part with more rows than it prints ("more than three payor entities for a
 * relation back year", "more than 2 relation back years") is expanded
 * "following the format of Schedule L" (irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b02).
 * The engine prints no expanded schedule: the rows that fit print, and the
 * last row of the part is a named gap.
 */

import { isoDayOf } from "../../currency/rates.js";
import type {
  Form1118ContestedTax,
  Form1118EarlierReturn,
  Form1118RedeterminationRow,
  Form1118ScheduleLValue,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import {
  printedRate,
  redeterminedDirectTaxes,
  rowAmounts,
  subtotalOf,
  twoYearRuleDate,
  yearOf,
  type RowAmounts,
  type Subtotal,
} from "./lines.js";

export interface Gap {
  gap: string;
}

/* One printed row: its values, or the gap that stands in its place. */
export type Slot<T> = T | Gap;

export interface PayorRow {
  payorName: string;
  payorId: string;
  owner: { name: string; id: string } | undefined;
  country: string;
  /* Column 4; undefined when no date is stated and the 2-year rule does not set it. */
  date: string | undefined;
  foreignTaxYearEnd: string;
  /* Column 9 as printed. */
  rate: string;
  /* Columns 6–8 and 10–12; undefined while column 9 is not a rate. */
  amounts: RowAmounts | undefined;
  contestedTaxReferenceId: string | undefined;
  twoYearRule: boolean;
  highTaxExceptionChanged: boolean;
}

export interface YearBlock {
  yearEnd: string;
  rows: Slot<PayorRow>[];
  subtotal: Subtotal | Gap | undefined;
}

/* One relation back year of Parts III and IV. */
export interface ChangeRow {
  yearEnd: string;
  original: Form1118EarlierReturn | undefined;
  /* Part III column 2. */
  directTaxes: number | Gap | undefined;
  /*
   * A foreign corporation's tax changed this year: the inclusions and deemed
   * paid taxes are figured again. Undefined while a row of the year does not
   * say whose tax changed, or how.
   */
  foreignCorporationChanged: boolean | undefined;
}

export interface ContestRow {
  relationBackYearEnd: string;
  payorName: string;
  referenceId: string;
  country: string;
  provisionalCredit: number;
  resolved: boolean;
  dateResolved: string | undefined;
  taxRefunded: number | undefined;
  additionalTaxPaid: number | undefined;
}

export interface Header {
  name: string;
  identifyingNumber: string;
  fiscalYear: { beginning: string; ending: string } | undefined;
  code: string;
  country: string | undefined;
  poolingYearElection: boolean;
}

export interface ScheduleLPlan {
  header: Header;
  partI: Slot<YearBlock>[] | Gap;
  partII: Slot<YearBlock>[];
  /* Parts III and IV share their rows: each relation back year of Parts I and II. */
  changes: Slot<ChangeRow>[];
  partV: Slot<ContestRow>[];
}

/* What the form prints: two relation back years, three payor entities each, five contested taxes. */
export const YEARS_PRINTED = 2;
export const PAYORS_PRINTED = 3;
export const CONTESTS_PRINTED = 5;

export const isGap = (value: unknown): value is Gap =>
  typeof value === "object" && value !== null && "gap" in value;

const expandGap = (part: string, what: string): Gap => ({
  gap: `${part} has ${what}: the instructions ask to expand Schedule L for them, following its format (irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b02), and the engine prints no expanded schedule.`,
});

export const CASH_BASIS_GAP: Gap = {
  gap: "An additional tax of the filer's own for an earlier year is not a foreign tax redetermination for a filer that credits taxes when paid: only a refund or a lower final tax is (cfr-26-2025::sec::s1.905-3::a-p2; irs-1118-schl-inst-2025::sec::who-must-file::b02). It is a tax paid this year, on this year's Form 1118.",
};

/* The rows that fit, then the gap on the last printed row when there are more. */
export function fitted<T>(items: readonly T[], printed: number, gap: Gap): Slot<T>[] {
  return items.length <= printed ? [...items] : [...items.slice(0, printed - 1), gap];
}

/* Most recent year first ("starting with the most recent", the Part I and II headings). */
const byYearDescending = (first: string, second: string) =>
  (isoDayOf(second) ?? "").localeCompare(isoDayOf(first) ?? "");

/*
 * A row says whose tax changed and whether it went up or down. Part III
 * column 2 takes the filer's own rows, and columns 4 to 14 depend on whether a
 * foreign corporation's tax changed (part-iii::b01), so a row without both
 * fills neither.
 */
const WHOSE_TAX = new Set(["filer", "foreign_corporation"]);
const CHANGES = new Set(["increase", "decrease"]);
export const isClassified = (row: Form1118RedeterminationRow) =>
  WHOSE_TAX.has(row.whoseTax) && CHANGES.has(row.change);

/* The 2-year rule's date is figured only for the filer's own tax (QUESTIONS.md). */
export const figuresTwoYearDate = (row: Form1118RedeterminationRow) =>
  row.change === "decrease" && row.twoYearRule === true && row.whoseTax === "filer";

function payorRow(row: Form1118RedeterminationRow): PayorRow {
  const twoYearRule = row.change === "decrease" && row.twoYearRule === true;
  return {
    payorName: row.payorName,
    payorId: row.payorId,
    owner: row.owner,
    country: row.country,
    date:
      row.date ?? (figuresTwoYearDate(row) ? twoYearRuleDate(row.relationBackYearEnd) : undefined),
    foreignTaxYearEnd: row.foreignTaxYearEnd,
    rate: printedRate(row.originalExchangeRate),
    amounts: rowAmounts(row),
    contestedTaxReferenceId: row.change === "increase" ? row.contestedTaxReferenceId : undefined,
    twoYearRule,
    highTaxExceptionChanged: row.highTaxExceptionChanged === true,
  };
}

export function yearsOf(rows: readonly Form1118RedeterminationRow[]): string[] {
  return [...new Set(rows.map((row) => row.relationBackYearEnd))].sort(byYearDescending);
}

/* Part I or Part II: the relation back years, most recent first, each with its payors and subtotal. */
export function yearBlocks(
  part: string,
  rows: readonly Form1118RedeterminationRow[],
): Slot<YearBlock>[] {
  const years = yearsOf(rows);
  const blocks = years.map((yearEnd): YearBlock => {
    const own = rows.filter((row) => row.relationBackYearEnd === yearEnd).map(payorRow);
    const gap = expandGap(part, `${own.length} payor entities for ${yearEnd}`);
    return {
      yearEnd,
      rows: fitted(own, PAYORS_PRINTED, gap),
      subtotal: own.length > PAYORS_PRINTED ? gap : subtotalOf(own.map((row) => row.amounts)),
    };
  });
  return fitted(blocks, YEARS_PRINTED, expandGap(part, `${years.length} relation back years`));
}

/* Column 10 of the rows, or undefined while one waits for its rate. */
function dollarsOf(rows: readonly Form1118RedeterminationRow[]): number[] | undefined {
  const amounts = rows.map((row) => rowAmounts(row)?.col10);
  return amounts.some((amount) => amount === undefined) ? undefined : (amounts as number[]);
}

/* A Part I row of the filer's own tax, on a filer that credits taxes when paid. */
const cashBasisIncrease = (row: Form1118RedeterminationRow, accrued: boolean) =>
  !accrued && row.change === "increase" && row.whoseTax === "filer";

/* Parts III and IV: one row for each relation back year of Parts I and II (part-iii::b01, part-iv::b01). */
export function changeRows(value: Form1118ScheduleLValue, accrued: boolean): Slot<ChangeRow>[] {
  const years = yearsOf(value.redeterminations);
  const rows = years.map((yearEnd): ChangeRow => {
    const ofYear = value.redeterminations.filter((row) => row.relationBackYearEnd === yearEnd);
    const own = ofYear.filter((row) => row.whoseTax === "filer");
    const original = value.earlierReturns.find(
      (entry) => yearOf(entry.relationBackYearEnd) === yearOf(yearEnd),
    );
    const classified = ofYear.every(isClassified);
    const up = dollarsOf(own.filter((row) => row.change === "increase"));
    const down = dollarsOf(own.filter((row) => row.change === "decrease"));
    const directTaxes = own.some((row) => cashBasisIncrease(row, accrued))
      ? CASH_BASIS_GAP
      : !classified || original === undefined || up === undefined || down === undefined
        ? undefined
        : redeterminedDirectTaxes(original.directTaxes, up, down);
    const foreignCorporationChanged = classified
      ? ofYear.some((row) => row.whoseTax === "foreign_corporation")
      : undefined;
    return { yearEnd, original, directTaxes, foreignCorporationChanged };
  });
  return fitted(
    rows,
    YEARS_PRINTED,
    expandGap("Parts III and IV", `${years.length} relation back years`),
  );
}

/*
 * Whether Part V reports the contest this year: Schedule L is filed "for each
 * subsequent tax year up to and including the tax year in which the contest is
 * resolved" (irs-1118-inst-2025::sec::election-to-claim-a-provisional-credit-for::b01,
 * ::b03). A contest whose column 1 is this year is on this year's Form 7204,
 * not in Part V; a contest resolved before this year is not reported.
 */
export function reportsContest(contest: Form1118ContestedTax, taxYear: number): boolean {
  const year = yearOf(contest.relationBackYearEnd);
  if (year === undefined || Number(year) >= taxYear) return false;
  if (!contest.resolved) return true;
  const resolvedIn = yearOf(contest.dateResolved ?? "");
  return resolvedIn === undefined || Number(resolvedIn) >= taxYear;
}

const positiveDollars = (amount: number | undefined) =>
  amount !== undefined && amount > 0 ? roundDollars(amount) : undefined;

/* Part V (part-v::b01, b02): columns 8 to 10 for a resolved contest only. */
export function contestRows(contests: readonly Form1118ContestedTax[]): Slot<ContestRow>[] {
  const rows = contests.map((contest) => ({
    relationBackYearEnd: contest.relationBackYearEnd,
    payorName: contest.payorName,
    referenceId: contest.referenceId,
    country: contest.country,
    provisionalCredit: roundDollars(contest.provisionalCredit),
    resolved: contest.resolved,
    dateResolved: contest.resolved ? contest.dateResolved : undefined,
    taxRefunded: contest.resolved ? positiveDollars(contest.taxRefunded) : undefined,
    additionalTaxPaid: contest.resolved ? positiveDollars(contest.additionalTaxPaid) : undefined,
  }));
  return fitted(rows, CONTESTS_PRINTED, expandGap("Part V", `${rows.length} contested taxes`));
}

export interface PlanInputs {
  header: Header;
  /* Form 1118 Schedule B, Part I: the filer credits foreign taxes when they accrue. */
  accrued: boolean;
  taxYear: number;
}

export function scheduleLPlan(value: Form1118ScheduleLValue, inputs: PlanInputs): ScheduleLPlan {
  const increases = value.redeterminations.filter((row) => row.change === "increase");
  const decreases = value.redeterminations.filter((row) => row.change === "decrease");
  const contests = (value.contests ?? []).filter((contest) =>
    reportsContest(contest, inputs.taxYear),
  );
  return {
    header: inputs.header,
    partI: increases.some((row) => cashBasisIncrease(row, inputs.accrued))
      ? CASH_BASIS_GAP
      : yearBlocks("Part I", increases),
    partII: yearBlocks("Part II", decreases),
    changes: changeRows(value, inputs.accrued),
    partV: contestRows(contests),
  };
}
