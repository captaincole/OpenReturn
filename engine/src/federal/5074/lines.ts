/*
 * Form 5074's arithmetic. Pure functions: no facts read, no fields read.
 * Column A is Guam, column B is the CNMI; each function works on one column.
 */

import type {
  TerritoryListedAmount,
  TerritoryNetIncome,
  TerritorySourceAmounts,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";

/*
 * Who must file (irs-5074-form-2025::sec::future-developments::b01): "You
 * report adjusted gross income (AGI) of $50,000 or more" and "At least $5,000
 * of the gross income on your return is from either Guam or CNMI sources."
 */
export const AGI_THRESHOLD = 50000;
export const TERRITORY_GROSS_INCOME_THRESHOLD = 5000;

/* Part I, lines 1 to 16, whole dollars: each line is rounded, line 16 adds the rounded lines. */
export interface Form5074PartI {
  line1?: number;
  line2?: number;
  line3?: number;
  line4?: number;
  line5?: number;
  line6?: number;
  line7?: number;
  line8?: number;
  line9?: number;
  line10?: number;
  line11?: number;
  line12?: number;
  line13?: number;
  line14?: number;
  line15?: number;
  line16?: number;
}

/* Part III, lines 31 to 35. */
export interface Form5074PartIII {
  line31?: number;
  line32?: number;
  line33?: number;
  line34?: number;
  line35?: number;
}

const netOf = (part: TerritoryNetIncome | undefined) => roundDollars(part?.amount);

/* Line 15 adds every kind of other income before it rounds (the 1040 rounding rule). */
export const listedTotal = (items: TerritoryListedAmount[] | undefined): number | undefined =>
  roundDollars(sumOrBlank(...(items ?? []).map((item) => item.amount)));

/*
 * Lines 1 to 15 (irs-5074-form-2025::sec::face-part-i::b01), each the stated
 * amount from the territory's sources, rounded to whole dollars. Line 16:
 * "Total income. Add lines 1 through 15"; blank when no line has an amount.
 */
export function partILines(amounts: TerritorySourceAmounts): Form5074PartI {
  const lines = {
    line1: roundDollars(amounts.wages),
    line2: roundDollars(amounts.interest),
    line3: roundDollars(amounts.dividends),
    line4: roundDollars(amounts.taxableRefunds),
    line5: roundDollars(amounts.alimonyReceived),
    line6: netOf(amounts.business),
    line7: netOf(amounts.capitalGain),
    line8: netOf(amounts.otherGains),
    line9: roundDollars(amounts.iraDistributions),
    line10: roundDollars(amounts.pensionsAndAnnuities),
    line11: netOf(amounts.rentalAndPassThrough),
    line12: netOf(amounts.farm),
    line13: roundDollars(amounts.unemployment),
    line14: roundDollars(amounts.socialSecurity),
    line15: listedTotal(amounts.otherIncome),
  };
  return { ...lines, line16: sumOrBlank(...Object.values(lines)) };
}

/* Part III (face-part-iii::b01): lines 31 to 34 as stated, line 35 "Add lines 31 through 34". */
export function partIIILines(amounts: TerritorySourceAmounts): Form5074PartIII {
  const lines = {
    line31: roundDollars(amounts.estimatedTaxPayments),
    line32: roundDollars(amounts.civilianGovernmentWithholding),
    line33: roundDollars(amounts.armedForcesWithholding),
    line34: roundDollars(amounts.otherWithholding),
  };
  return { ...lines, line35: sumOrBlank(...Object.values(lines)) };
}

/* The gross income of a net amount: the stated gross income, else the amount when above 0. */
const grossOf = (part: TerritoryNetIncome | undefined): number =>
  part === undefined ? 0 : (part.grossIncome ?? atLeast(0, part.amount));

const NET_INCOME_KEYS = [
  "business",
  "capitalGain",
  "otherGains",
  "rentalAndPassThrough",
  "farm",
] as const;

/*
 * True when any net-income entry omits grossIncome: the $5,000 test reads
 * gross income, not net profit or loss (future-developments::b01; 26 CFR
 * §§ 301.7654-1(a)(2)(ii), 1.61-3(a)).
 */
export const hasOmittedGrossIncome = (amounts: TerritorySourceAmounts): boolean =>
  NET_INCOME_KEYS.some((key) => {
    const part = amounts[key];
    return part !== undefined && part.grossIncome === undefined;
  });

/*
 * The territory's gross income, for the $5,000 test (future-developments::b01).
 * Each amount kind counts as it is (a taxable amount is gross income); a net
 * kind counts its gross income; other income counts each item above 0.
 */
export function territoryGrossIncome(amounts: TerritorySourceAmounts): number {
  const other = (amounts.otherIncome ?? []).map((item) => atLeast(0, item.amount));
  return sum(
    atLeast(0, amounts.wages),
    atLeast(0, amounts.interest),
    atLeast(0, amounts.dividends),
    atLeast(0, amounts.taxableRefunds),
    atLeast(0, amounts.alimonyReceived),
    grossOf(amounts.business),
    grossOf(amounts.capitalGain),
    grossOf(amounts.otherGains),
    atLeast(0, amounts.iraDistributions),
    atLeast(0, amounts.pensionsAndAnnuities),
    grossOf(amounts.rentalAndPassThrough),
    grossOf(amounts.farm),
    atLeast(0, amounts.unemployment),
    atLeast(0, amounts.socialSecurity),
    ...other,
  );
}

export const meetsGrossIncomeTest = (grossIncome: number): boolean =>
  grossIncome >= TERRITORY_GROSS_INCOME_THRESHOLD;

export const meetsAgiTest = (agi: number): boolean => agi >= AGI_THRESHOLD;

/* Line 6 or line 12 holds an amount: the column needs its self-employment income for lines 21 to 23. */
export const hasSelfEmploymentLines = (amounts: TerritorySourceAmounts): boolean =>
  (amounts.business?.amount ?? 0) !== 0 || (amounts.farm?.amount ?? 0) !== 0;

/*
 * The fraction of lines 21 to 23 and of line 25: "(1) dividing your Guam or
 * CNMI source ... income by your total (worldwide) ... income"
 * (lines-21-through-23::b01, line-25::b01). Kept from 0 to 1 (QUESTIONS.md);
 * 0 when the whole is 0 or less.
 */
export function territoryFraction(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.min(1, atLeast(0, part) / whole);
}

/* "(2) multiplying the total amount of each deduction ... by the result in (1)", to the nearest dollar. */
export const territoryShare = (deduction: number, fraction: number): number =>
  roundDollars(deduction * fraction);

/*
 * Line 25's compensation from the territory, on the IRA Deduction Worksheet's
 * terms (lines 8 to 10: wages, alimony, and net earnings from self-employment
 * above 0): Part I lines 1 and 5, and the territory's part of the
 * worldwide net earnings by the self-employment fraction (QUESTIONS.md).
 */
export function territoryCompensation(
  partI: Form5074PartI,
  selfEmploymentEarnings: number,
  selfEmploymentFraction: number,
): number {
  return (
    sum(partI.line1, partI.line5) + atLeast(0, selfEmploymentEarnings) * selfEmploymentFraction
  );
}

/* Line 29: "Add lines 17 through 28" with the other deductions line-29::b01 names; blank with none. */
export const line29 = (parts: Array<number | undefined>): number | undefined =>
  sumOrBlank(...parts);

/* Line 30: "Adjusted gross income. Subtract line 29 from line 16"; blank when both are blank. */
export function line30(
  line16: number | undefined,
  total29: number | undefined,
): number | undefined {
  if (line16 === undefined && total29 === undefined) return undefined;
  return sum(line16) - sum(total29);
}
