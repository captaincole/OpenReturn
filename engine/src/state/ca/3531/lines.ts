/*
 * FTB 3531, California Competes Tax Credit: the arithmetic, pure. Written by
 * hand from ca-3531-face-2025 and ca-3531-inst-2025; no published example
 * with numbers exists (QUESTIONS.md).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";

/* "Use credit code 233 when you claim this credit" (ca-3531-inst-2025::sec::line-8a-credit-claimed::b01). */
export const COMPETES_CREDIT_CODE = "233";
/* The Credit Table's name for code 233 (ca-540-sched-p-inst-2025::sec::credit-table::b01). */
export const COMPETES_CREDIT_NAME = "California Competes Tax";

/*
 * "The total of all business credits including the carryover of any business
 * credit for the taxable year may not reduce the 'net tax' ... by more than
 * $5,000,000" for taxable years 2024 to 2026 (ca-3531-inst-2025::sec::general-information::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* The limit can bind only when the tax the credits offset (Form 540 line 35) is above it. */
export const limitCanBind = (form540Line35: number): boolean =>
  form540Line35 > BUSINESS_CREDIT_LIMIT;

export const TAX_YEAR = 2025;
/* "available for taxable years beginning on and after January 1, 2014" (::b-description::b01). */
export const FIRST_CREDIT_YEAR = 2014;
/*
 * "the unused credit may be carried over for up to six years"
 * (::f-carryover::b01): a credit earned in 2019 is carried to 2020 through
 * 2025, so 2019 is the earliest year a 2025 carryover can come from.
 */
export const CARRYOVER_YEARS = 6;
export const EARLIEST_CARRYOVER_YEAR = TAX_YEAR - CARRYOVER_YEARS;
/* A credit earned before 2019: its six years ended before 2025, unless a limitation extended them. */
export const pastSixYears = (yearEarned: number | undefined): boolean =>
  yearEarned !== undefined && yearEarned < EARLIEST_CARRYOVER_YEAR;

/* Part I has two agreement lines (1a and 1b) and Part IV six rows (the form). */
export const OWN_AGREEMENT_LINES = 2;
export const PART_IV_ROWS = 6;

/* Line 8b: "If you are not a corporation, enter -0-" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/*
 * Line 8c: "enter the amount of credit that would have otherwise been
 * available to reduce tax in this tax year but for the $5,000,000 credit
 * limitation" (::line-8c-credit-amount-to-be-elected-as-refundable-in-future-years::b01).
 * When the limit cannot bind, nothing is disallowed, so nothing can be elected.
 */
export const ELECTED_REFUNDABLE_UNDER_THE_LIMIT = 0;

/* One amount as the form prints it: whole dollars (AGENTS.md, nearest dollar). */
export const wholeDollars = (amount: number): number => roundDollars(amount);

/* Line 2: "Add line 1a and line 1b" (the form). A blank line 1b adds nothing. */
export const line2 = (line1a: number, line1b: number | undefined): number => sum(line1a, line1b);

/*
 * Line 4a: "add the amounts and enter the total on line 4a"
 * (ca-3531-inst-2025::sec::line-4a-pass-through-california-competes-tax-credit::b01).
 *
 * DECISION (2026-11-28, by the author, 3531-1): each K-1 credit is rounded to
 * whole dollars before line 4a adds them.
 * - Form 1040 instructions: "include cents when adding the amounts and round
 *   off only the total" (irs-1040-inst-2025::sec::rounding-off-to-whole::b01).
 * - Part IV lists each K-1 credit as its own row, column (c) "the amount
 *   available for use in the current year"
 *   (ca-3531-inst-2025::sec::line-11-column-c-credit-amount-available-for-use::b01),
 *   and line 8a is Part IV's column (d) total (the form): whole-dollar rows.
 * The engine follows the rows, as decisions A96, A142 and A166 do: column
 * (c) then adds to line 7, and no dollar of rounding sits between them.
 */
export const line4a = (credits: readonly number[]): number => sum(...credits.map(wholeDollars));

/* Line 5a: "Add line 3 and line 4a" (the form). A skipped line adds nothing. */
export const line5a = (line3: number | undefined, line4aAmount: number | undefined): number =>
  sum(line3, line4aAmount);

/* Line 6: the carryover rows from prior years, each in whole dollars (::line-6-credit-carryover-from-prior-year-s::b01). */
export const line6 = (carryovers: readonly number[]): number =>
  sum(...carryovers.map(wholeDollars));

/* Line 7: "Add line 5a and line 6" (the form); "S corporations, add line 5b and line 6" does not apply to an individual. */
export const line7 = (line5aAmount: number, line6Amount: number): number =>
  line5aAmount + line6Amount;

/*
 * The credit used without Schedule P (540): "the smaller of the amount in
 * column (a) or the amount in column (c) from the previous line"
 * (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 * "This credit can reduce regular tax below the tentative minimum tax"
 * (ca-3531-inst-2025::sec::d-limitations::b02), so no TMT floor applies.
 */
export const creditUsedUpToTax = (available: number, taxLeft: number): number =>
  Math.min(available, atLeast(0, taxLeft));

/*
 * Line 9: "Add lines 8a, 8b, and 8c, subtract the result from line 7" (the
 * form). The credit the tax could not use carries over ("Include any such
 * amounts here", ::line-9-credit-carryover-available-for-future-years::b01).
 */
export const line9 = (line7Amount: number, line8a: number, line8b: number, line8c: number) =>
  atLeast(0, line7Amount - line8a - line8b - line8c);

/*
 * Part IV column (d): the credit claimed (line 8a) spread over the rows in
 * their order, each row up to its column (c), the oldest year first (the
 * DECISION 3531-3 in partIV.ts).
 */
export function claimedByRow(available: readonly number[], claimed: number): number[] {
  let left = atLeast(0, claimed);
  return available.map((amount) => {
    const used = Math.min(amount, left);
    left -= used;
    return used;
  });
}

/* Column (e): "Subtract column (d) from column (c)" (::line-11-column-e-credit-carryover::b01). */
export const columnE = (columnC: number, columnD: number): number => columnC - columnD;

/* Line 11 total of column (d): the rows added. */
export const totalClaimed = (columnD: readonly number[]): number => sum(...columnD);
