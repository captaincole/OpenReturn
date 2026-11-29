/*
 * Form 5713, International Boycott Report: the rows of its tables and the
 * answers the rows settle. Pure functions; the fact is in
 * facts/kinds/internationalBoycott.ts. The form computes no tax: "Figure the
 * loss of tax benefits on Schedules A and C or Schedules B and C (Form 5713)"
 * (irs-5713-inst-2025::sec::schedules-a-b-and-c::b01).
 */

import {
  boycottEntityOf,
  boycottOperationsIn,
  type BoycottCooperationCode,
  type BoycottEntity,
  type BoycottEntityKind,
  type BoycottPerson,
  type BoycottTable,
  type InternationalBoycottReportValue,
} from "../../facts/kinds/internationalBoycott.js";

/* The rows each table prints (irs-5713-face-2025): line 8 a–o, lines 9 and 10 a–h, line 13b a–p. */
export const TABLE_ROWS: Record<BoycottTable, number> = {
  listed_israel: 15,
  nonlisted_israel: 8,
  other_boycott: 8,
};
export const LINE_13B_ROWS = 16;

/* The header: the engine prepares calendar-year 2025 returns; the year boxes take two digits. */
export const TAX_YEAR_BEGINNING = "January 1";
export const TAX_YEAR_ENDING = "December 31";
export const TAX_YEAR_LAST_TWO_DIGITS = "25";

/* Line 13a's parts, by the line 13b code that names the same type (irs-5713-inst-2025::sec::line-13b::b02). */
export const LINE_13A_PARTS: Record<BoycottCooperationCode, string> = {
  "01": "1a",
  "02": "1b",
  "03": "1c",
  "04": "1d",
  "05": "2",
};

/* What a row of lines 8, 9, 10 and 13b names in columns (1) to (4). */
export interface RowActivity {
  country: string;
  person: BoycottPerson;
  entity?: BoycottEntity;
  activityCode: string;
  activityDescription: string;
}

/* A row of line 8, 9 or 10, with the operations it holds. */
export interface OperationRow extends RowActivity {
  operationIds: string[];
}

/* A row of line 13b: one country, person and type, with the totals of columns (6) and (8). */
export interface RequestRow extends RowActivity {
  code: BoycottCooperationCode;
  requests: number;
  agreements: number;
}

/* The same person in the same country: the taxpayer or spouse, for themselves or for one entity. */
function personInCountry(activity: { country: string; person: string; entityId?: string }) {
  return [activity.country.trim().toLowerCase(), activity.person, activity.entityId ?? ""].join(
    "|",
  );
}

/*
 * Line 8: "Use a separate line for each country or each person having
 * operations in that country. Do not use separate lines for separate
 * operations by the same person in the same country"
 * (irs-5713-inst-2025::sec::line-8::b01). Lines 9 and 10 "use the same
 * procedure" (line-9::b01, line-10::b01). A row keeps the activity of the
 * first operation recorded (QUESTIONS.md).
 */
export function operationRows(
  report: InternationalBoycottReportValue,
  table: BoycottTable,
): OperationRow[] {
  const rows = new Map<string, OperationRow>();
  for (const operation of boycottOperationsIn(report, table)) {
    const key = personInCountry(operation);
    const row = rows.get(key);
    if (row !== undefined) {
      row.operationIds.push(operation.id);
      continue;
    }
    rows.set(key, {
      country: operation.country,
      person: operation.person,
      entity: boycottEntityOf(report, operation.entityId),
      activityCode: operation.activityCode,
      activityDescription: operation.activityDescription,
      operationIds: [operation.id],
    });
  }
  return [...rows.values()];
}

/*
 * Line 13b: "Use a separate line for each country, person, and type of
 * participation or cooperation. Do not use separate lines for similar types of
 * participation or cooperation by the same person in the same country."
 * Column (6) is "the total number of requests of the same type that were
 * received by the same person in the same country", column (8) the total of
 * agreements (irs-5713-inst-2025::sec::line-13b::b01).
 */
export function requestRows(report: InternationalBoycottReportValue): RequestRow[] {
  const rows = new Map<string, RequestRow>();
  for (const request of report.requests) {
    const key = `${personInCountry(request)}|${request.code}`;
    const row = rows.get(key);
    if (row !== undefined) {
      row.requests += request.requests;
      row.agreements += request.agreements;
      continue;
    }
    rows.set(key, {
      country: request.country,
      person: request.person,
      entity: boycottEntityOf(report, request.entityId),
      activityCode: request.activityCode,
      activityDescription: request.activityDescription,
      code: request.code,
      requests: request.requests,
      agreements: request.agreements,
    });
  }
  return [...rows.values()].filter((row) => row.requests > 0 || row.agreements > 0);
}

/* Line 11: "Were you requested to participate in or cooperate with an international boycott?" */
export const anyRequest = (rows: readonly RequestRow[]) => rows.some((row) => row.requests > 0);

/* Line 12: "Did you participate in or cooperate with an international boycott?" An agreement is participation (line-12::b01). */
export const anyAgreement = (rows: readonly RequestRow[]) => rows.some((row) => row.agreements > 0);

/*
 * Line 13a: "Check 'Yes' for any requests received or agreements entered into
 * or continuing in effect during the period covered by the report"
 * (irs-5713-inst-2025::sec::part-ii::b01), for the type the line names.
 */
export function line13a(
  rows: readonly RequestRow[],
  code: BoycottCooperationCode,
): { requested: boolean; agreed: boolean } {
  const ofType = rows.filter((row) => row.code === code);
  return {
    requested: ofType.some((row) => row.requests > 0),
    agreed: ofType.some((row) => row.agreements > 0),
  };
}

/* The entities the operations and requests name: the ones whose boycott information this report carries. */
export function reportedEntities(report: InternationalBoycottReportValue): BoycottEntity[] {
  const named = new Set(
    [...report.operations, ...report.requests].map((activity) => activity.entityId),
  );
  return report.entities.filter((entity) => named.has(entity.id));
}

/*
 * Lines 7a, 7g, 7h: the taxpayer reports the operations of "any foreign
 * corporation in which you are a U.S. shareholder, any partnership in which
 * you are a partner, or any trust of which you are treated as the owner under
 * section 671" (irs-5713-inst-2025::sec::lines-8-through-13::b01, b02), so an
 * entity of that kind with an operation or a request answers the question Yes.
 */
export const reportsForKind = (
  report: InternationalBoycottReportValue,
  kind: BoycottEntityKind,
): boolean => reportedEntities(report).some((entity) => entity.kind === kind);

/* Line 7b: any of those foreign corporations is a controlled foreign corporation; undefined while one is unanswered. */
export function anyControlledForeignCorporation(
  report: InternationalBoycottReportValue,
): boolean | undefined {
  const corporations = reportedEntities(report).filter(
    (entity) => entity.kind === "foreign_corporation",
  );
  if (corporations.some((entity) => entity.controlledForeignCorporation === true)) return true;
  if (corporations.some((entity) => entity.controlledForeignCorporation === undefined)) {
    return undefined;
  }
  return false;
}

/*
 * Column (2): "Enter the identifying number of each person having operations
 * ... If you ... [are] the U.S. shareholder of a foreign corporation which has
 * operations ..., enter your EIN ... Then, in parentheses, enter the name and
 * EIN, if available, of the foreign corporation having the operation"
 * (irs-5713-inst-2025::sec::line-8::b01). A partnership or trust the taxpayer
 * reports for prints the same way (QUESTIONS.md).
 */
export function identifyingNumberText(personNumber: string, entity?: BoycottEntity): string {
  if (entity === undefined) return personNumber;
  const entityNumber =
    entity.identifyingNumber === undefined ? "" : `, ${entity.identifyingNumber}`;
  return `${personNumber} (${entity.name}${entityNumber})`;
}

/* One Form 8873 as line 6e and line 7j need it (federal/8873/figures.ts Form8873Copy). */
export interface ExtraterritorialCopy {
  key: string;
  gap?: string;
  part4Gap?: string;
  waits: boolean;
  part4?: { line49?: number; line52?: number };
}

const NO_LINE_49 = (key: string) =>
  `${key}: Form 8873 figures line 49 only with a reduction on line 50 ("If you do not have a reduction ... skip lines 46 through 51"), and line 6e is "your foreign trade income that otherwise qualifies for the extraterritorial income exclusion (Form 8873, line 49)" (irs-5713-inst-2025::sec::line-6e::b01).`;

/*
 * Line 6e: "Enter on line 6e your foreign trade income that otherwise
 * qualifies for the extraterritorial income exclusion (Form 8873, line 49)"
 * (irs-5713-inst-2025::sec::line-6e::b01), the total of every Form 8873.
 * Blank with none; a string is the reason the line is a gap.
 */
export function line6eFromCopies(
  copies: readonly ExtraterritorialCopy[],
): number | string | undefined {
  if (copies.length === 0) return undefined;
  let total = 0;
  for (const copy of copies) {
    const gap = copy.gap ?? copy.part4Gap;
    if (gap !== undefined) return gap;
    if (copy.waits) return undefined;
    const line49 = copy.part4?.line49;
    if (line49 === undefined) return NO_LINE_49(copy.key);
    total += line49;
  }
  return total;
}

/*
 * Line 7j: "Are you excluding extraterritorial income ... from gross income?"
 * Yes when a Form 8873 has an exclusion on line 52; undefined while one waits;
 * a string is the gap that hides the answer.
 */
export function excludesExtraterritorialIncome(
  copies: readonly ExtraterritorialCopy[],
): boolean | string | undefined {
  for (const copy of copies) {
    const gap = copy.gap ?? copy.part4Gap;
    if (gap !== undefined) return gap;
    if (copy.waits) return undefined;
  }
  return copies.some((copy) => (copy.part4?.line52 ?? 0) > 0);
}
