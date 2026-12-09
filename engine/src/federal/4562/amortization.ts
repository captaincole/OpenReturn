/*
 * Form 4562 Part VI, amortization (lines 42–44). "Complete line 42 only for
 * those costs you amortize for which the amortization period begins during
 * your tax year beginning in 2025" (irs-4562-inst-2025::sec::line-42::b01);
 * line 43 takes the amortization of costs that began before 2025
 * (::line-43::b01). A cost listed with the 2025 costs that began in another
 * year is amortized by its months in 2025: one that began earlier goes on
 * line 43, one that begins later has nothing in 2025.
 */

import type { ActivityDepreciation, AmortizedCost } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";

const MONTHS = 12;
const TAX_YEAR = 2025;
const CODE_SECTION_PREFIXES: ReadonlyArray<string> = ["IRC", "SECTION", "SEC"];

/* The Code section as letters and digits only, upper case, without leading "IRC" or "Sec.": "§ 174A(c)" is "174AC". */
export function normalizedCodeSection(codeSection: string): string {
  let letters = [...codeSection.toUpperCase()]
    .filter((char) => (char >= "0" && char <= "9") || (char >= "A" && char <= "Z"))
    .join("");
  while (true) {
    const prefix = CODE_SECTION_PREFIXES.find((each) => letters.startsWith(each));
    if (prefix === undefined) return letters;
    letters = letters.slice(prefix.length);
  }
}

const yearOf = (cost: AmortizedCost) => Number(cost.beginsOn.split("-")[0]);
const monthOf = (cost: AmortizedCost) => Number(cost.beginsOn.split("-")[1]);

/* The cost's amortization period begins in 2025: a line 42 row. */
export const beginsIn2025 = (cost: AmortizedCost) => yearOf(cost) === TAX_YEAR;

/* The costs of line 42: those whose period begins in 2025. */
export const line42Costs = (depreciation: ActivityDepreciation | undefined) =>
  (depreciation?.amortizedCosts ?? []).filter(beginsIn2025);

/* Line 42 column (f), cents kept: the amount over the period, times the months of the period in 2025. */
export function amortizationExact(cost: AmortizedCost, amount = cost.amount): number {
  const monthsIn2025 = Math.min(cost.periodMonths, MONTHS - monthOf(cost) + 1);
  return (amount / cost.periodMonths) * monthsIn2025;
}

/* Line 42 column (f) as printed: rounded to the dollar. */
export function amortizationThisYear(cost: AmortizedCost, amount = cost.amount): number {
  return roundDollars(amortizationExact(cost, amount));
}

/*
 * A cost's 2025 amortization whatever year its period began: the amount over
 * the period, times the months of the period that fall in 2025 (none for a
 * period that ends before 2025 or begins after it). Cents kept.
 */
export function amortizationIn2025(cost: AmortizedCost): number {
  const startIndex = (yearOf(cost) - TAX_YEAR) * MONTHS + monthOf(cost) - 1;
  const endIndex = startIndex + cost.periodMonths;
  const months = Math.max(0, Math.min(endIndex, MONTHS) - Math.max(startIndex, 0));
  return (cost.amount / cost.periodMonths) * months;
}

/*
 * Line 43: the stated amortization of costs that began before 2025, plus the
 * 2025 part of a listed cost whose period began before 2025. Blank with none.
 */
export function line43(depreciation: ActivityDepreciation | undefined): number | undefined {
  const earlier = (depreciation?.amortizedCosts ?? []).filter((cost) => yearOf(cost) < TAX_YEAR);
  const prior = depreciation?.priorYearAmortization;
  if (earlier.length === 0 && prior === undefined) return undefined;
  return roundDollars(sum(...earlier.map(amortizationIn2025), prior));
}

/*
 * Line 44: line 42 column (f) plus line 43. Column (f) follows
 * irs-4562-inst-2025::sec::line-42 ("Dividing the amount in column (c) by the
 * number of months over which the costs are to be amortized and multiplying the
 * result by the number of months in the amortization period included in your
 * tax year"). The total adds the column with its cents and rounds once:
 * "If you have to add two or more amounts to figure the amount to enter on a
 * line, include cents when adding the amounts and round off only the total"
 * (irs-1040-inst-2025::sec::rounding-off-to-whole::b01). Undefined when the
 * activity amortizes nothing.
 */
export function line44(depreciation: ActivityDepreciation | undefined): number | undefined {
  const costs = depreciation?.amortizedCosts ?? [];
  const prior = depreciation?.priorYearAmortization;
  if (costs.length === 0 && prior === undefined) return undefined;
  return roundDollars(sum(...costs.map(amortizationIn2025), prior));
}
