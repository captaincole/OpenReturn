/*
 * Schedule D (Form 8995-A): the patron reduction of a patron of a specified
 * agricultural or horticultural cooperative. "Patrons of agricultural or
 * horticultural cooperatives are required to reduce their QBI component by the
 * lesser of: 9% of QBI allocable to qualified payments from a specified
 * cooperative, or 50% of W-2 wages allocable to qualified payments"
 * (irs-8995a-inst-2025::sec::line-14::b01). Pure arithmetic.
 */

import { roundDollars } from "../../money.js";
import { partIBusinesses } from "../8995-a/lines.js";
import type { QbiBusiness, QbiFilingInfo } from "../qbi/filingInfo.js";

export const SCHEDULE_D_COLUMNS = ["a", "b", "c"] as const;
export type ScheduleDColumn = (typeof SCHEDULE_D_COLUMNS)[number];

/* Line 3: "Multiply line 2 by 9% (0.09)" (irs-8995a-schd-face-2025::sec::face-page-1::b01). */
export const QBI_RATE = 0.09;
/* Line 5: "Multiply line 4 by 50% (0.50)". */
export const WAGE_RATE = 0.5;

export interface PatronReduction {
  line3: number;
  line5: number;
  line6: number;
}

/* Lines 3, 5 and 6 from whole-dollar lines 2 and 4; line 6 is the smaller of lines 3 and 5. */
export function patronReduction(line2: number, line4: number): PatronReduction {
  const line3 = roundDollars(line2 * QBI_RATE);
  const line5 = roundDollars(line4 * WAGE_RATE);
  return { line3, line5, line6: Math.min(line3, line5) };
}

/* A business with Form 1099-PATR box 7 qualified payments: a column of Schedule D. */
export const isPatronBusiness = (business: QbiBusiness) => (business.qualifiedPayments ?? 0) > 0;

type ColumnInfo = Pick<QbiFilingInfo, "filingStatus" | "mustFile" | "qbiBusinesses">;

/*
 * The columns: Form 8995-A's Part I businesses (its three columns) that received
 * qualified payments, in Part I order; line 6 goes to Form 8995-A line 14 "for the
 * corresponding trade, business, or aggregation". Undefined while Part I waits.
 */
export function scheduleDBusinesses(
  form: Record<string, unknown>,
  info: ColumnInfo,
): QbiBusiness[] | undefined {
  return partIBusinesses(form, info)?.filter(isPatronBusiness);
}

export function scheduleDColumnOf(
  form: Record<string, unknown>,
  info: ColumnInfo,
  business: QbiBusiness,
): ScheduleDColumn | undefined {
  const index = scheduleDBusinesses(form, info)?.findIndex(
    (each) => each.factKey === business.factKey,
  );
  return index === undefined || index < 0 || index >= SCHEDULE_D_COLUMNS.length
    ? undefined
    : SCHEDULE_D_COLUMNS[index];
}

/* The Form 8995-A Part I column (a, b, or c) of a Schedule D business, for reading Form 8995-A lines 2 and 4. */
export function partIColumnOf(
  form: Record<string, unknown>,
  info: ColumnInfo,
  business: QbiBusiness,
): ScheduleDColumn | undefined {
  const index = partIBusinesses(form, info)
    ?.slice(0, SCHEDULE_D_COLUMNS.length)
    .findIndex((each) => each.factKey === business.factKey);
  return index === undefined || index < 0 ? undefined : SCHEDULE_D_COLUMNS[index];
}
