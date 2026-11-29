/*
 * FTB 3531 Part IV, line 11: "Complete this table to determine credit claimed
 * on line 8a" (ca-3531-inst-2025::sec::part-iv-credit-claimed::b01). One row
 * per agreement and year: the carryover rows, the agreements of the
 * taxpayer's own (earned in 2025) and the K-1 credits. Column (c) is the
 * amount "available for use in the current year" (::line-11-column-c-credit-amount-available-for-use::b01),
 * column (d) "the amount claimed in the current year for each agreement
 * listed" (::line-11-column-d-credit-claimed::b01), column (e) column (c)
 * less column (d) (::line-11-column-e-credit-carryover::b01).
 */

import { unsupported, type Unsupported } from "../../../types.js";
import type { Form3531FilingInfo } from "./filingInfo.js";
import { claimedByRow, columnE, PART_IV_ROWS, TAX_YEAR, wholeDollars } from "./lines.js";

/* One row of line 11 before the claim is spread. */
export interface PartIVRow {
  agreementNumber: string;
  yearEarned: number;
  available: number;
}

/* One row with columns (d) and (e). */
export interface PartIVFilledRow extends PartIVRow {
  claimed: number;
  carryover: number;
}

export const MORE_ROWS_THAN_PART_IV = unsupported(
  "The credit has more agreement and year rows than the six of FTB 3531 Part IV, line 11; the instructions do not say where the others go.",
);

/*
 * The rows, oldest year first; a tie keeps the order carryovers, agreements,
 * K-1 credits. Undefined while an answer waits. Rows of 0 are left out.
 */
export function partIVRows(info: Form3531FilingInfo): PartIVRow[] | undefined {
  const competes = info.competes;
  if (competes === undefined || competes.carryovers === undefined) return undefined;
  const carried = competes.carryovers.map((row) => ({
    agreementNumber: row.agreementNumber,
    yearEarned: row.yearEarned,
    available: row.amount,
  }));
  const own = competes.agreements.map((row) => ({
    agreementNumber: row.agreementNumber,
    yearEarned: TAX_YEAR,
    available: row.creditEarned,
  }));
  const passThrough = competes.passThroughRows.map((row) => ({
    agreementNumber: row.agreementNumber,
    yearEarned: row.yearEarned,
    available: row.credit,
  }));
  const rows = [...carried, ...own, ...passThrough];
  const complete = rows.every(
    (row) =>
      row.agreementNumber !== undefined &&
      row.yearEarned !== undefined &&
      row.available !== undefined,
  );
  if (!complete) return undefined;
  return (rows as PartIVRow[])
    .map((row) => ({ ...row, available: wholeDollars(row.available) }))
    .filter((row) => row.available > 0)
    .sort((first, second) => first.yearEarned - second.yearEarned);
}

/*
 * DECISION (2026-11-28, by the author, 3531-3): line 8a, the credit the tax
 * allows, is spread over the Part IV rows oldest year first, each row up to
 * its column (c).
 * - Column (d): "Enter the amount claimed in the current year for each
 *   agreement listed" (ca-3531-inst-2025::sec::line-11-column-d-credit-claimed::b01):
 *   no order among the rows.
 * - The carryover lasts "up to six years or until the credit is exhausted,
 *   whichever occurs first" (::f-carryover::b01), so each row's year decides
 *   when its column (e) ends; R&TC 17059.2(e) gives "the following taxable
 *   year, and succeeding five taxable years" (ca-rtc-2025::sec::s17059.2::e).
 * The engine uses the oldest credit first on every return, so the credit
 * closest to its last year is used before it expires. It changes no line
 * total, only which row's column (e) carries the unused part.
 */
export function filledPartIVRows(rows: readonly PartIVRow[], line8a: number): PartIVFilledRow[] {
  const claimed = claimedByRow(
    rows.map((row) => row.available),
    line8a,
  );
  return rows.map((row, index) => ({
    ...row,
    claimed: claimed[index],
    carryover: columnE(row.available, claimed[index]),
  }));
}

/* The row at `index` (0 to 5), undefined past the last row, a gap with more than six rows. */
export function partIVRowAt(
  rows: readonly PartIVFilledRow[],
  index: number,
): PartIVFilledRow | Unsupported | undefined {
  if (rows.length > PART_IV_ROWS) return MORE_ROWS_THAN_PART_IV;
  return rows[index];
}
