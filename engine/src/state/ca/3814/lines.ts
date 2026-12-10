/*
 * FTB 3814, New Donated Fresh Fruits or Vegetables Credit: the arithmetic,
 * pure. Written by hand from ca-3814-inst-2025 and the form face
 * (ca-3814-face-2025); no published example with numbers exists (QUESTIONS.md).
 */

import type { CaFreshFruitValuation } from "../../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../../money.js";

/*
 * "a credit in the amount equal to 15% of the qualified value of the donated
 * fresh fruits, vegetables, or other qualified donation items"
 * (ca-3814-inst-2025::sec::b-description::b01); Part II line 2: "Multiply
 * line 1 by 15% (.15)" (ca-3814-face-2025::sec::face-part-ii::b01).
 */
export const CREDIT_RATE = 0.15;

/*
 * "The New Donated Fresh Fruits or Vegetables Credit is available for each
 * taxable year beginning on or after January 1, 2017, and before January 1,
 * 2027" (ca-3814-inst-2025::sec::b-description::b01). The engine figures 2025.
 */
export const FIRST_CREDIT_YEAR = 2017;
export const LAST_CREDIT_YEAR = 2026;
export const TAX_YEAR = 2025;

/* The credit is open for a taxable year from 2017 to 2026 (the dates above). */
export const creditYearOpen = (year: number): boolean =>
  year >= FIRST_CREDIT_YEAR && year <= LAST_CREDIT_YEAR;

/* A donation counts on this year's form when it was made in the taxable year. */
export const donatedInTaxYear = (isoDate: string): boolean => isoDate.startsWith(`${TAX_YEAR}-`);

/* Part I prints rows a to u (ca-3814-face-2025::sec::face-part-i::b01). */
export const PRINTED_ROWS = 21;

/*
 * "The total of all business credits including the carryover of any business
 * credit for the taxable year may not reduce the 'net tax' ... by more than
 * $5,000,000" for taxable years 2024 to 2026 (ca-3814-inst-2025::sec::credit-limitation::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* "Use credit code 238 when you claim this credit" (ca-3814-inst-2025::sec::line-6a::b01). */
export const FRESH_FRUIT_CREDIT_CODE = "238";

/*
 * The Credit Table's name for code 238 is "New Donated Fresh Fruits or
 * Vegetables" (ca-540-sched-p-inst-2025::sec::credit-table::b01). It does not
 * fit the printed name boxes of Form 540 lines 43 and 44 and Schedule P (540)
 * Section A2, so the name is shortened; the code names the credit, as for
 * FTB 3547's "Donated Ag Transportation" (3547/lines.ts).
 */
export const FRESH_FRUIT_CREDIT_NAME = "New Donated Fruits/Veg";

/* Line 6b: "If you are not a corporation, enter 0" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/*
 * One Part I row's qualified value, with its cents (ca-3814-inst-2025::sec::c-qualifications::b01):
 * - own wholesale sales: the weighted average wholesale price of the month,
 *   the sales dollars over the units sold, times the quantity donated;
 * - USDA market price: the month's regional wholesale price per unit times
 *   the quantity;
 * - certificate: the value the certificate prints.
 * Undefined when the month's sales count no units: the weighted average has
 * no price then, and the USDA price applies instead.
 */
export function qualifiedValueOf(quantity: number, valuation: CaFreshFruitValuation) {
  switch (valuation.method) {
    case "own_wholesale_sales":
      if (valuation.wholesaleSalesUnits <= 0) return undefined;
      return (quantity * valuation.wholesaleSalesDollars) / valuation.wholesaleSalesUnits;
    case "usda_market_price":
      return quantity * valuation.marketPricePerUnit;
    case "certificate":
      return valuation.qualifiedValue;
  }
}

/* Column (e) as printed: each row in whole dollars (AGENTS.md, whole-dollar rounding). */
export const columnE = (value: number): number => roundDollars(atLeast(0, value));

/*
 * Part I line 2: "Add the amounts in column (e)" (the form). The rows are
 * computed amounts, so the total keeps their cents and rounds once (AGENTS.md,
 * "A total of computed rows"); Part II line 1 copies it.
 */
export const partILine2 = (values: readonly number[]): number =>
  roundDollars(sum(...values.map((value) => atLeast(0, value))));

/* Part II line 2: "Multiply line 1 by 15% (.15)" (the form), from the whole-dollar line 1. */
export const line2 = (line1: number): number => roundDollars(line1 * CREDIT_RATE);

/*
 * Part II line 3: "If you received pass-through donated fresh fruits or
 * vegetables credit(s) ... add the amounts and enter the total"
 * (ca-3814-inst-2025::sec::line-3::b01). The cents are kept while adding and
 * only the total is rounded (AGENTS.md, document sums).
 */
export const line3 = (credits: readonly number[]): number => roundDollars(sum(...credits));

/* Part II line 4: last year's line 7 in whole dollars ("Credit carryover from prior year", the form). */
export const line4 = (carryover: number): number => roundDollars(atLeast(0, carryover));

/* Part II line 5: "Add line 2, line 3, and line 4" (the form). */
export const line5 = (line2Amount: number, line3Amount: number, line4Amount: number): number =>
  line2Amount + line3Amount + line4Amount;

/*
 * Part II line 7: "Add lines 6a, 6b, and 6c, subtract the result from line 5"
 * (the form). The credit the tax could not use stays in it: "Credit limited by
 * your tax liability ... can, however, be carried over for future years.
 * Include any such amounts here" (ca-3814-inst-2025::sec::line-7::b01).
 *
 * DECISION (2026-12-10, by the author, 3814-1): line 7 is the form's
 * arithmetic also when line 4 holds 2018 credit, whose seven years end with
 * 2025.
 * - The form: line 7 "Credit carryover available for future years. Add lines
 *   6a, 6b, and 6c, subtract the result from line 5"
 *   (ca-3814-face-2025::sec::face-part-ii::b01).
 * - F Carryover: "the unused credit may be carried over to reduce the tax in
 *   the following seven years or until exhausted, whichever occurs first"
 *   (ca-3814-inst-2025::sec::f-carryover::b01), so unused 2018 credit cannot
 *   reach 2026.
 * The form's arithmetic wins, as on FTB 3540 column (g) (3540-1) and FTB 3531
 * line 9: line 7 keeps the unused 2018 credit, and next year's carryover fact
 * leaves it out. No 2025 tax changes.
 */
export const line7 = (line5Amount: number, claimed: number, assigned: number, refundable: number) =>
  atLeast(0, line5Amount - claimed - assigned - refundable);
