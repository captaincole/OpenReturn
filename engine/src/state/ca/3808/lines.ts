/*
 * FTB 3808, the Manufacturing Enhancement Area credit summary: the arithmetic,
 * pure. Written by hand from ca-3808-booklet-2025 for an individual on Form
 * 540. Worksheet I (the MEA share and the MEA business income) and Schedule Z
 * (the hiring credit carryover limit). The booklet's examples with numbers are
 * unit tests (tests/unit/state/ca/3808/lines.test.ts).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";
import { averageApportionment, type Factor } from "../3807/lines.js";

export { averageApportionment, type Factor };

/* "Use credit code 211 to claim the MEA hiring credit carryover" (ca-3808-booklet-2025::sec::credit-code::b01). */
export const MEA_CREDIT_CODE = "211";
/*
 * The Credit Table's name is "Manufacturing Enhancement Area Hiring"
 * (ca-540-sched-p-inst-2025::sec::credit-table::b07); the box takes the
 * booklet's short name.
 */
export const MEA_CREDIT_NAME = "MEA Hiring";

/*
 * The $5,000,000 limit on business credits for 2024 to 2026: business credits
 * "may not reduce the 'net tax' ... by more than $5,000,000"
 * (ca-3808-booklet-2025::sec::credit-limitation::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/*
 * "If the business operates solely within a single former MEA and all its
 * property and payroll are solely within that single former MEA, enter 100%
 * (1.00) on Section A, line 4"
 * (ca-3808-booklet-2025::sec::instructions-for-worksheet-i-income-or-loss-apportionment-manufacturing-enhancement-area::b01).
 */
export const WHOLLY_WITHIN_MEA = 1;

/*
 * Qualifying 1987 SIC codes for the MEA hiring credit: 0211 through 0291,
 * 0723, or 2011 through 3999
 * (ca-3808-booklet-2025::sec::standard-industrial-classification-manual-1987-edition-partial-listing::b03).
 */
export function isQualifyingMeaSicCode(sicCode: string): boolean {
  const trimmed = sicCode.trim();
  if (!/^\d{4}$/.test(trimmed)) return false;
  const code = Number(trimmed);
  return (code >= 211 && code <= 291) || code === 723 || (code >= 2011 && code <= 3999);
}

/*
 * Worksheet I, Section A line 4 is FTB 3807's rule word for word: "1/2 of
 * line 3", each factor "column (b) ÷ column (a)", and "Factors with zero
 * balances in the totals of column (a) will not be included"
 * (::section-a-income-apportionment-2::b03, ::b04). The booklet's combined
 * report example prints 800,000 ÷ 1,200,000 as 66.66% and the average as
 * 73.33% (::corporations-filing-a-combined-report::b03), as FTB 3807's does,
 * so the same function (four places, the digits after them dropped) serves.
 */

/* One row of Worksheet I, Section B: column (a) times column (b), with cents. */
export const apportioned = (amount: number, percentage: number): number => amount * percentage;

/*
 * Worksheet I, Section B line 14: "Add line 3, line 10, and line 13, column
 * (c), and line 5, column (b)" (::part-iii-taxpayer-s-trade-or-business-see-instructions::b01):
 * every row's apportioned amount. The cents are kept while adding and only the
 * total is rounded (AGENTS.md, document sums). The booklet's example: $156,000
 * (::part-i-computation-of-credit-limitations::b03).
 */
export const meaBusinessIncome = (apportionedRows: readonly number[]): number =>
  roundDollars(sum(...apportionedRows));

export interface ScheduleZPartI {
  line1: number;
  line3: number;
  line4a: number;
  line4b: number;
  line5: number;
}

/*
 * Schedule Z, Part I for an individual. Line 1: "Individuals: Enter the amount
 * from Worksheet I, Section B, line 14, column (c) on this line and on line 3
 * (skip line 2)" (the form). A line 14 that is "a negative amount" leaves "no
 * business income attributable to the former MEA. You cannot utilize any of
 * the MEA hiring credit carryover"; only "a positive amount" goes on lines 1
 * and 3 (::section-a-income-apportionment-2::b06), so line 1 is 0 then. Line
 * 4a: "Compute the tax as if the former MEA taxable income represented all of
 * your taxable income", with "the tax table or tax rate schedule in your tax
 * booklet for your filing status" (::part-i-computation-of-credit-limitations::b01);
 * line 4b Form 540 line 35; line 5 "the smaller of line 4a or line 4b" (the
 * form). `taxOn` is the tax table or rate schedule for the filing status.
 */
export function scheduleZPartI(
  line14: number,
  form540Line35: number,
  taxOn: (amount: number) => number,
): ScheduleZPartI {
  const line1 = atLeast(0, line14);
  const line4a = taxOn(line1);
  return {
    line1,
    line3: line1,
    line4a,
    line4b: form540Line35,
    line5: Math.min(line4a, form540Line35),
  };
}

/*
 * The MEA credit Schedule P (540) Section A2 offers, column (a): the hiring
 * credit carryover limited by line 5. Line 6A column (f) is "never greater
 * than col. (d) or col. (e)" (the form), so it is the smaller of the two.
 *
 * DECISION (2026-11-28, by the author, 3808-2): Schedule P (540) column (a)
 * holds the MEA credit after the Schedule Z line 5 limit, not the whole
 * carryover.
 * - Schedule P (540): column (a) is "the amount of credit available to offset
 *   tax", column (b) "the smaller of the amount in column (a) or the amount in
 *   column (c) from the previous line", and column (d) the carryover, column
 *   (a) less column (b) (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 * - FTB 3808: "The amount of the MEA hiring credit carryover you can claim on
 *   your California tax return is limited by the amount of tax attributable to
 *   the MEA business income" (ca-3808-booklet-2025::sec::credit-carryover-limitations::b01),
 *   and line 6B column (g) "includes both the Schedule P ... limitation and the
 *   limitation based on MEA business income"
 *   (::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b02),
 *   which Schedule P column (d) equals only when column (a) is the whole carryover.
 * The engine follows the column arithmetic, as FTB 3807 and FTB 3809 do
 * (decisions A84, A91): with the whole carryover in column (a), column (b)
 * could pass line 5 and use credit the MEA limit forbids. Schedule P column
 * (d) then holds only the part Schedule P limits; line 6B column (g) holds the
 * whole carryover.
 */
export const creditOffered = (line5: number, hiring: number): number =>
  Math.min(atLeast(0, line5), atLeast(0, hiring));

export interface ScheduleZPartII {
  line6Ae: number;
  line6Af: number;
  line6Bb: number;
  line6Bd: number;
  line6Be: number;
  line6Bg: number;
}

/*
 * Schedule Z, Part II (ca-3808-booklet-2025::sec::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b01, ::b02).
 * `used` is the MEA credit Schedule P (540) column (b) lets the return take.
 * - 6A (e): "Enter the amount from line 5".
 * - 6A (f): the credit "used on Schedule P ... column (b)", never above 6A (e)
 *   or 6B (d).
 * - 6B (b): last year's line 6B column (g). 6B (d): column (b) less column
 *   (c); an individual leaves (c) blank.
 * - 6B (e): "Compare the amounts on line 6A, column (e) and line 6A, column
 *   (f). Enter the smaller amount." 6B (g): 6B (d) less 6B (e).
 * The booklet's example: line 5 $7,000 and a $300 carryover: 6A (f) 300, 6B (e)
 * 300, 6B (g) 0 (::example-part-ii::b01,
 * ::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts-see-instructions::b01).
 */
export function scheduleZPartII(line5: number, hiringCarryover: number, used: number) {
  const line6Bd = hiringCarryover;
  const line6Af = Math.min(atLeast(0, used), line5, line6Bd);
  const line6Be = Math.min(line5, line6Af);
  return {
    line6Ae: line5,
    line6Af,
    line6Bb: hiringCarryover,
    line6Bd,
    line6Be,
    line6Bg: line6Bd - line6Be,
  } satisfies ScheduleZPartII;
}
