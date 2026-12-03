/*
 * Schedule B (Form 5713), Specifically Attributable Taxes and Income: the
 * schedules, their rows and their totals. Pure functions. The facts are the
 * boycott report (facts/kinds/internationalBoycott.ts) and the amounts that
 * attach to its operations (facts/kinds/internationalBoycottAttribution.ts).
 */

import {
  type AttributedOperation,
  type BoycottOperation,
  type BoycottTable,
  type IcDiscAttribution,
  type InternationalBoycottAttributedValue,
  type InternationalBoycottReportValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sumOrBlank } from "../../money.js";

/* The rows a to n of one schedule (irs-5713-schb-form-2025::sec::face-page-1::b01); line o is the total. */
export const ROW_LETTERS = "abcdefghijklmn".split("");
export const ROWS_PER_SCHEDULE = ROW_LETTERS.length;

/* The header box "Israel": the operations of Form 5713 lines 8 and 9 are in the boycott of Israel (federal/5713). */
export const ISRAEL = "Israel";
const ISRAEL_TABLES: readonly BoycottTable[] = ["listed_israel", "nonlisted_israel"];

/* One line of the schedule: one boycott operation (face-page-1::b01, "Use a separate line for each operation"). */
export interface ScheduleBRow {
  operationId: string;
  /* Column (1): the country that requires participation (columns-1-through-7::b01). */
  country: string;
  /* Columns (2) and (3): the principal business activity of the operation. */
  activityCode: string;
  activityDescription: string;
  /* Columns (4) to (6), in dollars with their cents; each prints rounded. */
  foreignTaxes?: number;
  subpartFIncome?: number;
  icDiscIncome?: number;
}

/* One schedule: one boycott, by the country being boycotted. */
export interface ScheduleBCopy {
  boycottedCountry: string;
  rows: ScheduleBRow[];
}

/* Line o, columns (4) to (7): the amounts Schedule C (Form 5713) lines 2b, 3b, 4b and 5b take. */
export interface ScheduleBColumnTotals {
  foreignTaxes?: number;
  subpartFIncome?: number;
  icDiscIncome?: number;
  fscIncome?: number;
}

/*
 * Column (6) for a shareholder of an IC-DISC
 * (irs-5713-schb-form-2025::sec::columns-1-through-7::b03): "1. Determine the
 * portion of the amount on Form 1120-IC-DISC, Schedule J, Part I, line 7,
 * that is attributable to the boycott operation. 2. Subtract that amount from
 * the IC-DISC's taxable income attributable to the boycott operation ... 3.
 * ... If you are not a C corporation, determine your pro rata share of the
 * remainder." The filer is an individual, so the 16/17 of a C corporation
 * never applies. A remainder below 0 defers nothing, so it counts as 0
 * (QUESTIONS.md).
 */
export function icDiscColumn6(icDisc: IcDiscAttribution): number {
  const remainder = atLeast(0, icDisc.taxableIncome - icDisc.scheduleJLine7Portion);
  return remainder * icDisc.proRataShare;
}

const countryKey = (country: string) => country.trim().toLowerCase();

/* Which boycott an operation serves: Israel for lines 8 and 9 of Form 5713, else the stated country. */
function boycottOf(operation: BoycottOperation, entry: AttributedOperation): string | undefined {
  return ISRAEL_TABLES.includes(operation.table) ? ISRAEL : entry.boycottedCountry?.trim();
}

const entryOf = (attributed: InternationalBoycottAttributedValue, operationId: string) =>
  attributed.operations.find((entry) => entry.operationId === operationId);

/*
 * The operations the amounts fact does not settle: no entry, or a boycott
 * operation of Form 5713 line 10 with no boycotted country. Cade asks again.
 */
export function unsettledOperations(
  report: InternationalBoycottReportValue,
  attributed: InternationalBoycottAttributedValue,
): string[] {
  return report.operations
    .filter((operation) => {
      const entry = entryOf(attributed, operation.id);
      if (entry === undefined) return true;
      return entry.boycottOperation && boycottOf(operation, entry) === undefined;
    })
    .map((operation) => operation.id);
}

/* The entries that name no operation of the report: an amount the schedule cannot place. */
export function unknownOperationIds(
  report: InternationalBoycottReportValue,
  attributed: InternationalBoycottAttributedValue,
): string[] {
  const ids = new Set(report.operations.map((operation) => operation.id));
  return attributed.operations
    .map((entry) => entry.operationId)
    .filter((operationId) => !ids.has(operationId));
}

/*
 * DECISION (2026-11-29, by the author, 5713-schedule-b-1): column (2) is "the
 * principal business activity code of the boycott operation"
 * (irs-5713-schb-form-2025::sec::columns-1-through-7::b01), while Form 5713
 * prints "the principal business activity code number ... of the person that
 * has the boycott operation" (irs-5713-inst-2025::sec::line-8::b02). The
 * engine follows the schedule's own text: an entry may state the operation's
 * code and description, and without one the row takes the report's, because
 * a person's principal activity is the operation's in the usual case of one
 * business.
 */
function rowOf(operation: BoycottOperation, entry: AttributedOperation): ScheduleBRow {
  return {
    operationId: operation.id,
    country: operation.country,
    activityCode: entry.activityCode ?? operation.activityCode,
    activityDescription: entry.activityDescription ?? operation.activityDescription,
    foreignTaxes: entry.foreignTaxes,
    subpartFIncome: entry.subpartFIncome,
    icDiscIncome: entry.icDisc === undefined ? undefined : icDiscColumn6(entry.icDisc),
  };
}

/*
 * The schedules: "If you are involved in more than one international boycott,
 * use a separate Schedule B (Form 5713) ... for each boycott"
 * (irs-5713-schb-form-2025::sec::face-page-1::b01). Only boycott operations
 * print (boycott-operations::b01), one row each, in the order of the report.
 * The boycott of Israel comes first, then the others in the order recorded.
 * Call it after unsettledOperations is empty.
 */
export function scheduleBCopies(
  report: InternationalBoycottReportValue,
  attributed: InternationalBoycottAttributedValue,
): ScheduleBCopy[] {
  const copies = new Map<string, ScheduleBCopy>();
  copies.set(countryKey(ISRAEL), { boycottedCountry: ISRAEL, rows: [] });
  for (const operation of report.operations) {
    const entry = entryOf(attributed, operation.id);
    const boycott = entry === undefined ? undefined : boycottOf(operation, entry);
    if (entry === undefined || !entry.boycottOperation || boycott === undefined) continue;
    const key = countryKey(boycott);
    const copy = copies.get(key) ?? { boycottedCountry: boycott, rows: [] };
    copy.rows.push(rowOf(operation, entry));
    copies.set(key, copy);
  }
  return [...copies.values()].filter((copy) => copy.rows.length > 0);
}

/* A table with more operations than its 14 rows: the schedule has no continuation rule. */
export const overflows = (copy: ScheduleBCopy) => copy.rows.length > ROWS_PER_SCHEDULE;

/*
 * Line o, one column: the rows keep their cents and the total rounds once
 * (AGENTS.md, a total of computed rows); blank when no row has an amount.
 */
function columnTotal(
  rows: readonly ScheduleBRow[],
  pick: (row: ScheduleBRow) => number | undefined,
): number | undefined {
  return roundDollars(sumOrBlank(...rows.map(pick)));
}

/*
 * Line o of one schedule. Column (7) is an FSC's own income: Schedule C
 * (Form 5713) line 5b is completed only after "Yes" to Form 5713 line 7i ("Are
 * you a foreign sales corporation") and goes "on line 2, Schedule F, Form
 * 1120-FSC" (irs-5713-schc-form-2025::sec::face-page-1::b04), so for an
 * individual it is always blank.
 */
export function copyTotals(copy: ScheduleBCopy): ScheduleBColumnTotals {
  return {
    foreignTaxes: columnTotal(copy.rows, (row) => row.foreignTaxes),
    subpartFIncome: columnTotal(copy.rows, (row) => row.subpartFIncome),
    icDiscIncome: columnTotal(copy.rows, (row) => row.icDiscIncome),
    fscIncome: undefined,
  };
}

/* The totals of every schedule: one schedule per boycott, and Schedule C adds their line o amounts. */
export function allCopiesTotals(copies: readonly ScheduleBCopy[]): ScheduleBColumnTotals {
  const totals = copies.map(copyTotals);
  return {
    foreignTaxes: sumOrBlank(...totals.map((each) => each.foreignTaxes)),
    subpartFIncome: sumOrBlank(...totals.map((each) => each.subpartFIncome)),
    icDiscIncome: sumOrBlank(...totals.map((each) => each.icDiscIncome)),
    fscIncome: undefined,
  };
}
