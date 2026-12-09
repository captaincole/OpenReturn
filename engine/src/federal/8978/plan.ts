/*
 * The Forms 8978 of the return, from the Forms 8986 and the year facts: which
 * statements belong to 2025, the columns of each source, the copies (the AAR
 * form first, four columns to a form), and each column's lines.
 */

import {
  makePartnerAdjustmentYearFactKey,
  type Form8986Fact,
  type PartnerAdjustmentSource,
  type PartnerAdjustmentYearFactValue,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { utcDate } from "../8621/interest.js";
import {
  attributeRow,
  columnTotals,
  rowPlace,
  statementRow,
  type ScheduleARow,
} from "../8978-schedule-a/rows.js";
import {
  columnInterest,
  columnLines,
  COLUMNS_PER_FORM,
  correctedAmounts,
  formTotals,
  interestInputGap,
  REPORTING_YEAR,
  type FiguredColumn,
  type FormTotals,
  type PreviousAmounts,
} from "./lines.js";

/*
 * One column of a copy: its year, its Schedule A rows, and its lines once
 * every answer is in. The rows are the Form 8986 rows of the year, then the
 * partner-level amounts of its year fact; rowsComplete is false while the
 * year fact is missing, so the partner-level amounts are not known yet.
 */
export interface PlannedColumn {
  taxYear: number;
  rows: ScheduleARow[];
  rowsComplete: boolean;
  lines?: FiguredColumn;
}

export interface Form8978Copy {
  source: PartnerAdjustmentSource;
  columns: PlannedColumn[];
  /* Lines 14, 16 and 18; undefined while a column waits. */
  totals?: FormTotals;
}

export interface Form8978Plan {
  copies: Form8978Copy[];
  /* Why the engine cannot figure the forms; every amount line is a gap. */
  gap?: string;
  /* The year facts a column waits for. */
  waitingKeys: string[];
}

/* A statement placed on the return: its source, its first affected year, and its Schedule A rows. */
export interface PlacedStatement {
  key: string;
  source: PartnerAdjustmentSource;
  firstAffectedYear: number;
  rows: ScheduleARow[];
  listsPenalties: boolean;
}

/*
 * The reporting year is "the partner's tax year that includes the date the
 * audited or AAR partnership furnished the Forms 8986", Part II item G
 * (irs-8978-inst-2025::sec::purpose-of-this-form::b07); a pass-through
 * partner's later date does not move it (::where-and-when-to-file::b01,
 * Example 1). A calendar-year partner: the year of the date.
 */
export function reportingYearOf(fact: Form8986Fact): number | undefined {
  const furnished = fact.value.dateFurnished;
  return typeof furnished === "string" ? utcDate(furnished)?.getUTCFullYear() : undefined;
}

/* Boxes 1 and 2 of Part I item A are an audit; 3 and 4 an AAR (::completing-form-8978-and-schedule-a::b03). */
export const sourceOf = (fact: Form8986Fact): PartnerAdjustmentSource =>
  fact.value.submitter === "aar_partnership" || fact.value.submitter === "pass_through_of_aar"
    ? "aar"
    : "bba_audit";

/*
 * The first affected year: the partner's tax year that holds the end of the
 * reviewed year (::purpose-of-this-form::b03). A statement from a
 * pass-through partner relates to its own year (Part III item C,
 * QUESTIONS.md). A calendar-year partner: the year of that date.
 */
function firstAffectedYearOf(fact: Form8986Fact): number | undefined {
  const end = fact.value.passThroughPartner?.taxYearEnded ?? fact.value.reviewYearEnded;
  return typeof end === "string" ? utcDate(end)?.getUTCFullYear() : undefined;
}

/* A statement on the return, or the reason the engine cannot place it. */
export function placeStatement(fact: Form8986Fact): PlacedStatement | string {
  const name = fact.value.partnershipName;
  if (reportingYearOf(fact) === undefined) {
    return `The Form 8986 from ${name} has no valid Part II item G date furnished.`;
  }
  const year = firstAffectedYearOf(fact);
  if (year === undefined) return `The Form 8986 from ${name} has no valid review year date.`;
  if (year >= REPORTING_YEAR) {
    return `The Form 8986 from ${name} relates to ${year}, not to a year before the reporting year ${REPORTING_YEAR}.`;
  }
  const source = sourceOf(fact);
  const rows: ScheduleARow[] = [];
  for (const row of fact.value.adjustments) {
    if (source === "aar" && (row.approvedModifications ?? 0) !== 0) {
      return `The AAR Form 8986 from ${name} shows approved modifications on Part V line "${row.lineNumber}", which do not apply to an AAR push-out (26 CFR 301.6227-2(c)).`;
    }
    const place = rowPlace(fact.value.returnType, row);
    if (place === undefined) {
      return `The Form 8986 from ${name} has Part V line "${row.lineNumber}" on a Schedule K-1 the engine does not sort into Schedule A (Form ${fact.value.returnType}).`;
    }
    rows.push(statementRow(fact.value, row, place));
  }
  const listsPenalties = (fact.value.penalties ?? []).length > 0;
  return {
    key: fact.key,
    source,
    firstAffectedYear: year,
    rows,
    listsPenalties,
  };
}

/*
 * The applicable years of a source: each first affected year, and each year
 * whose fact has amounts or a statement for the source. "A year that is not
 * impacted does not have to be shown" (::completing-form-8978-and-schedule-a::b02).
 */
function yearsOf(
  source: PartnerAdjustmentSource,
  statements: ReadonlyArray<PlacedStatement>,
  years: ReadonlyMap<number, PartnerAdjustmentYearFactValue>,
): number[] {
  const found = new Set<number>();
  for (const statement of statements) {
    if (statement.source === source) found.add(statement.firstAffectedYear);
  }
  for (const [taxYear, value] of years) {
    const attributes = (value.attributeAdjustments ?? []).filter((each) => each.source === source);
    if (statementFor(value, source) !== undefined || attributes.length > 0) found.add(taxYear);
  }
  return [...found].sort((first, second) => first - second);
}

const statementFor = (value: PartnerAdjustmentYearFactValue, source: PartnerAdjustmentSource) =>
  source === "aar" ? value.aar : value.bbaAudit;

interface ColumnContext {
  source: PartnerAdjustmentSource;
  statements: ReadonlyArray<PlacedStatement>;
  years: ReadonlyMap<number, PartnerAdjustmentYearFactValue>;
  /* The AAR form's corrected amounts by year, for the audit form's "previously reported". */
  aarColumns: ReadonlyMap<number, PlannedColumn>;
}

/* The column's previous amounts: the AAR form's corrected ones for the audit form, else the return's. */
function previousOf(
  context: ColumnContext,
  taxYear: number,
  value: PartnerAdjustmentYearFactValue,
): PreviousAmounts | "waits" {
  const aar = context.source === "bba_audit" ? context.aarColumns.get(taxYear) : undefined;
  if (aar !== undefined) return aar.lines === undefined ? "waits" : correctedAmounts(aar.lines);
  return {
    income: value.totalIncome,
    deductions: value.totalDeductions,
    credits: value.totalCredits,
    incomeTax: value.totalIncomeTax,
  };
}

/* The statements of the column: the source's Forms 8986 whose first affected year it is. */
const statementsOf = (context: ColumnContext, taxYear: number) =>
  context.statements.filter(
    (each) => each.source === context.source && each.firstAffectedYear === taxYear,
  );

/* The column's Schedule A rows: its Forms 8986 rows, then the partner-level amounts of its year fact. */
function rowsOf(context: ColumnContext, taxYear: number): ScheduleARow[] {
  const attributes = (context.years.get(taxYear)?.attributeAdjustments ?? []).filter(
    (each) => each.source === context.source,
  );
  return [
    ...statementsOf(context, taxYear).flatMap((each) => each.rows),
    ...attributes.map(attributeRow),
  ];
}

/*
 * One column's lines, undefined while an answer waits; a string is a gap.
 * Lines 1b, 3b and 9b are the column's Schedule A totals (columnTotals).
 */
function figureColumn(
  context: ColumnContext,
  taxYear: number,
  rows: ReadonlyArray<ScheduleARow>,
): FiguredColumn | undefined | string {
  const value = context.years.get(taxYear);
  const statement = value === undefined ? undefined : statementFor(value, context.source);
  if (value === undefined || statement === undefined) return undefined;
  // Line 15 waits for the penalty statement when a Form 8986 for the year lists a penalty.
  if (
    statement.penalties === undefined &&
    statementsOf(context, taxYear).some((each) => each.listsPenalties)
  )
    return undefined;
  const previous = previousOf(context, taxYear, value);
  if (previous === "waits") return undefined;
  const lines = columnLines({
    taxYear,
    source: context.source,
    previous,
    adjustments: columnTotals(rows),
    statement,
  });
  // Later/intervening years with a tax increase also wait when an earlier same-source Form 8986 lists penalties (26 CFR 301.6226-3(d)(2)).
  const earlierPenaltyListed = context.statements.some(
    (each) =>
      each.source === context.source && each.firstAffectedYear <= taxYear && each.listsPenalties,
  );
  if (statement.penalties === undefined && lines.line13 > 0 && earlierPenaltyListed) {
    return undefined;
  }
  if (lines.line15 > 0 && value.returnExtended === undefined) return undefined;
  const inputGap = interestInputGap(taxYear, context.source, statement);
  if (inputGap !== undefined) return inputGap;
  const interest = columnInterest(lines, context.source, value.returnExtended, statement);
  if (interest === undefined) return `Interest for ${taxYear} runs outside the rate table.`;
  return { ...lines, line17: roundDollars(interest) };
}

/* Every column of a source, in year order, with the year facts it waits for. */
function columnsOf(
  context: ColumnContext,
): { columns: PlannedColumn[]; waiting: string[] } | string {
  const columns: PlannedColumn[] = [];
  const waiting: string[] = [];
  for (const taxYear of yearsOf(context.source, context.statements, context.years)) {
    if (taxYear >= REPORTING_YEAR) {
      return `A Form 8978 column for ${taxYear} must be a year before the reporting year ${REPORTING_YEAR}.`;
    }
    const rows = rowsOf(context, taxYear);
    const figured = figureColumn(context, taxYear, rows);
    if (typeof figured === "string") return figured;
    if (figured === undefined) waiting.push(makePartnerAdjustmentYearFactKey(taxYear));
    columns.push({ taxYear, rows, rowsComplete: context.years.has(taxYear), lines: figured });
  }
  return { columns, waiting };
}

/* Four columns to a form, more forms when a source has more years (::what-s-new::b02). */
function copiesOf(source: PartnerAdjustmentSource, columns: PlannedColumn[]): Form8978Copy[] {
  const copies: Form8978Copy[] = [];
  for (let start = 0; start < columns.length; start += COLUMNS_PER_FORM) {
    const part = columns.slice(start, start + COLUMNS_PER_FORM);
    const figured = part.map((column) => column.lines);
    const totals = figured.every((lines) => lines !== undefined)
      ? formTotals(figured as FiguredColumn[])
      : undefined;
    copies.push({ source, columns: part, totals });
  }
  return copies;
}

/* The forms of the return. The AAR form is completed first (::example-2-completing-form-8978-and-schedule-a-for::b05). */
export function planForms(
  statements: ReadonlyArray<PlacedStatement>,
  years: ReadonlyMap<number, PartnerAdjustmentYearFactValue>,
): Form8978Plan {
  const aar = columnsOf({ source: "aar", statements, years, aarColumns: new Map() });
  if (typeof aar === "string") return { copies: [], gap: aar, waitingKeys: [] };
  const aarColumns = new Map(aar.columns.map((column) => [column.taxYear, column]));
  const audit = columnsOf({ source: "bba_audit", statements, years, aarColumns });
  if (typeof audit === "string") return { copies: [], gap: audit, waitingKeys: [] };
  return {
    copies: [...copiesOf("aar", aar.columns), ...copiesOf("bba_audit", audit.columns)],
    waitingKeys: [...new Set([...aar.waiting, ...audit.waiting])],
  };
}
