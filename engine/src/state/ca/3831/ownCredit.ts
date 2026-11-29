/*
 * FTB 3831 Question A, Worksheet 1 and line 1: the credit the taxpayer's own
 * business generates, from the stated business (pure). Lines 2 to 6 are in
 * creditUsed.ts.
 */

import type { CaHomelessHiringIndividual } from "../../../facts/index.js";
import type { HomelessHiringBusiness } from "./filingInfo.js";
import { creditForHours, worksheetTotal } from "./lines.js";

/* One Worksheet 1 row: columns (a) to (c). */
export interface WorksheetRow {
  individual: string;
  hours: number;
  credit: number;
}

/* Question A, Worksheet 1 and line 1; `line1` is undefined when Question A stops the form. */
export interface OwnCreditLines {
  lineA: "yes" | "no";
  rows: WorksheetRow[];
  line1?: number;
}

/*
 * The individuals claimed: "Only claim a credit for an eligible individual
 * for whom you obtained a tentative credit reservation"
 * (ca-3831-form-2025::sec::question-a::b01); "All eligible individuals listed
 * in this worksheet must have a tentative credit reservation" (Worksheet 1).
 */
export const claimedIndividuals = (
  individuals: readonly CaHomelessHiringIndividual[],
): CaHomelessHiringIndividual[] => individuals.filter((each) => each.tentativeCreditReservation);

/*
 * Question A: "Did the business receive a tentative credit reservation for
 * each claimed eligible individual? ... If no, stop" (the form). Each claimed
 * individual has one, so the answer is "Yes" with at least one, and "No"
 * when the business has none: the form stops and line 1 is blank. Worksheet
 * 1 lists each claimed individual with the chart's credit for the hours
 * ("based on the actual hours worked in the taxable year", ::line-1::b01),
 * and line 1 is Worksheet 1 line 2.
 *
 * DECISION (2026-11-28, by the author, 3831-2): the $30,000 limit covers
 * line 1 only, not the K-1 credits of line 2.
 * - R&TC 17053.80(a)(1): a credit "not to exceed thirty thousand dollars
 *   ($30,000) per taxpayer per taxable year" (ca-rtc-2025::sec::s17053.80::a-1).
 * - The form: line 1 "is limited to $30,000", line 4 "Add line 1 through line
 *   3" (ca-3831-form-2025::sec::face-part-i::b01); the chart: "up to $30,000
 *   per qualified taxpayer" (::credit-amount::b01), the employer.
 * The form's arithmetic wins: a K-1 credit was limited at the entity that
 * employed the individuals, so line 2 adds in full.
 */
export function ownCreditLines(business: HomelessHiringBusiness): OwnCreditLines {
  const claimed = claimedIndividuals(business.eligibleIndividuals);
  if (claimed.length === 0) return { lineA: "no", rows: [] };
  const rows = claimed.map((each) => ({
    individual: each.name,
    hours: each.hoursWorked,
    credit: creditForHours(each.hoursWorked),
  }));
  return { lineA: "yes", rows, line1: worksheetTotal(rows.map((row) => row.credit)) };
}
