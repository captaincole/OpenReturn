/*
 * The rows of Parts II to V as the form prints them. Columns (a) to (c) are
 * the employer, its EIN and the classification; the stated counts and hours
 * print as stated; each money column is rounded to the whole dollar, and the
 * columns the form computes use the rounded amounts
 * (irs-7220-inst-2025::sec::column-a::b02, ::column-a-2::b02,
 * ::column-a-3::b02, ::column-a-3::b03).
 */

import type {
  PwaApprenticeRow,
  PwaCorrectionRow,
  PwaEmployer,
  PwaGoodFaithRow,
  PwaWageRow,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import type { TableLayout, TableRow } from "./table.js";

/* "Multiply column (h) by $50" (irs-7220-inst-2025::sec::column-a-2::b02; Regulations section 1.45-8(f)(2)). */
export const APPRENTICESHIP_PENALTY_PER_HOUR = 50;
/* "Multiply column (e) by $5,000" (irs-7220-inst-2025::sec::column-a-3::b02; section 45(b)(7)(B)(i)(II)). */
export const PREVAILING_WAGE_PENALTY_PER_WORKER = 5_000;

export const PART_II: TableLayout = {
  prefix: "1.part2",
  rows: 18,
  attachedLine: 19,
  totalLine: 20,
  totals: ["d", "e", "f", "g", "h"],
};
export const PART_III: TableLayout = {
  prefix: "2.part3",
  rows: 16,
  attachedLine: 17,
  totalLine: 18,
  totals: ["d", "e", "f", "g", "h", "i"],
};
export const PART_IV: TableLayout = {
  prefix: "3.part4",
  rows: 16,
  attachedLine: 17,
  totalLine: 18,
  totals: ["d", "e", "f", "g_i", "g_ii", "g_iii"],
};
export const PART_V: TableLayout = {
  prefix: "4.part5",
  rows: 18,
  attachedLine: 19,
  totalLine: 20,
  totals: ["d", "e", "f"],
};

const EIN_DIGITS = 9;
const EIN_PREFIX_DIGITS = 2;
const isDigit = (character: string) => character >= "0" && character <= "9";

/* Column (b): "12-3456789" for nine digits; any other text prints as stated. */
export function einText(ein: string): string {
  const digits = [...ein].filter(isDigit).join("");
  if (digits.length !== EIN_DIGITS) return ein;
  return `${digits.slice(0, EIN_PREFIX_DIGITS)}-${digits.slice(EIN_PREFIX_DIGITS)}`;
}

const employerCells = (row: PwaEmployer): TableRow => ({
  a: row.employer,
  b: einText(row.ein),
  c: row.classification,
});

/* A count that prints only above 0 ("Leave blank if not applicable"). */
const above0 = (value: number | undefined): number | undefined =>
  value !== undefined && value > 0 ? value : undefined;

/* Part II: column (h) adds (f) and (g). */
export function wageRow(row: PwaWageRow): TableRow {
  const wages = roundDollars(row.wages);
  const fringe = roundDollars(row.fringeBenefits);
  return {
    ...employerCells(row),
    d: row.workers,
    e: row.hours,
    f: wages,
    g: fringe,
    h: wages + fringe,
  };
}

/*
 * Line 7 and the penalty columns: "none" without a qualifying project labor
 * agreement; "relieved" with one and no correction payment paid late (line 8
 * No, or every correction payment paid by the date of the claim); "late" with
 * one and a correction payment paid after that date; undefined while an answer
 * is missing (plan.ts lists the facility).
 */
export type PlaRelief = "none" | "relieved" | "late";

/*
 * DECISION (2026-12-16, by the author, 7220-3): under a qualifying project
 * labor agreement (line 7 Yes) the apprenticeship penalty of Part III column
 * (i) is blank, and so is the prevailing wage penalty of Part IV column (f)
 * when every correction payment was paid by the date of the claim. Column (h)
 * still prints the hours. A case the texts do not settle is a gap.
 * - The form: "Penalty amount (multiply column (h) by $50)", "(multiply column
 *   (e) by $5,000)" (irs-7220-face-2025::sec::face-part-iii::b01, ::face-part-iv::b01).
 * - The instructions: "The penalty payment required to cure a failure to
 *   satisfy the prevailing wage requirements or the apprenticeship
 *   requirements does not apply ... if the work is done pursuant to a
 *   qualifying PLA and any correction payment owed to any laborer or mechanic
 *   is paid on or before the date on which you claim the increased amount"
 *   (irs-7220-inst-2025::sec::project-labor-agreements-plas::b01).
 * - The regulations: the apprenticeship penalty "does not apply ... if the work
 *   is done pursuant to a Qualifying Project Labor Agreement", with no date
 *   (cfr-26-2025::sec::s1.45-8::f-2-v); the prevailing wage penalty does not
 *   apply with the agreement "and any correction payment owed ... is paid on
 *   or before the date on which the increased credit amount is claimed"
 *   (cfr-26-2025::sec::s1.45-7::c-6-ii).
 * Relieved, all three texts agree that no penalty is owed. Late, the prevailing
 * wage penalty is owed under both texts that speak to it; the apprenticeship
 * penalty is owed under the instructions and not under the regulation, so
 * column (i) is a gap for a person to decide. Workers relieved by the
 * agreement go in column (d), "the number of laborers and/or mechanics for
 * whom you are relying on penalty waiver requirements under Regulations
 * section 1.45-7(c)(6)" (irs-7220-inst-2025::sec::column-a-3::b01), whose
 * paragraph (ii) is the agreement: a column (e) count then is a gap.
 */
const LATE_APPRENTICESHIP =
  "Under a qualifying project labor agreement with a correction payment paid after the claim date, the instructions keep the $50 apprenticeship penalty (irs-7220-inst-2025::sec::project-labor-agreements-plas::b01) and the regulation waives it with no date (26 CFR 1.45-8(f)(2)(v)); a person decides (DECISION 7220-3).";
const RELIEVED_WORKERS =
  "Under a qualifying project labor agreement with every correction payment paid by the claim date, the $5,000 penalty does not apply (26 CFR 1.45-7(c)(6)(ii)); report these workers in column (d), as relying on the penalty waiver, not in column (e).";

/*
 * Part III: column (h) "Leave blank if the labor hours requirement and the
 * participation requirement were satisfied", and column (i) "Leave blank if
 * column (h) was blank" (irs-7220-inst-2025::sec::column-a-2::b02).
 */
export function apprenticeRow(row: PwaApprenticeRow, pla: PlaRelief | undefined): TableRow {
  const short = above0(row.hoursShort);
  const penalty = (hours: number) => {
    if (pla === "none") return roundDollars(hours * APPRENTICESHIP_PENALTY_PER_HOUR);
    return pla === "late" ? unsupported(LATE_APPRENTICESHIP) : undefined;
  };
  return {
    ...employerCells(row),
    d: row.apprentices,
    e: row.hours,
    f: roundDollars(row.wages),
    g: roundDollars(row.fringeBenefits),
    h: short,
    i: short === undefined ? undefined : penalty(short),
  };
}

/*
 * Part IV: column (e) "Leave blank if not applicable", and column (f) "Leave
 * blank if column (e) was blank"; column (g)(iii) adds (g)(i) and (g)(ii)
 * (irs-7220-inst-2025::sec::column-a-3::b01 to ::b03).
 */
export function correctionRow(row: PwaCorrectionRow, pla: PlaRelief | undefined): TableRow {
  const penalized = above0(row.workersWithPenalty);
  const payments = roundDollars(row.correctionPayments);
  const interest = roundDollars(row.interest);
  const penalty = (workers: number) => {
    if (pla === "relieved") return unsupported(RELIEVED_WORKERS);
    return pla === undefined ? undefined : workers * PREVAILING_WAGE_PENALTY_PER_WORKER;
  };
  return {
    ...employerCells(row),
    d: above0(row.workersUnderWaiver),
    e: penalized,
    f: penalized === undefined ? undefined : penalty(penalized),
    g_i: payments,
    g_ii: interest,
    g_iii: payments + interest,
  };
}

/*
 * Part V: column (g) for a request denied in whole or in part, column (h) for
 * no response ("Leave this box unchecked if the Registered Apprenticeship
 * Program didn't give a response", irs-7220-inst-2025::sec::column-a-4::b01).
 */
export function goodFaithRow(row: PwaGoodFaithRow): TableRow {
  return {
    ...employerCells(row),
    d: row.apprenticesRequested,
    e: row.hoursNeeded,
    f: row.hoursDenied,
    g: row.response === "denied" || undefined,
    h: row.response === "no_response" || undefined,
  };
}
