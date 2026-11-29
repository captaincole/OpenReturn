/*
 * Form 8858's own arithmetic, as pure functions: Schedule C's totals, Schedule
 * F's totals, Schedule H's adjustments and totals, and Schedule J's totals.
 * The amounts come in whole units of their column's currency (each input line
 * rounded to the nearest unit, the 1040 rule); a figured line uses the lines
 * it names, already rounded. The translation into U.S. dollars is
 * translation.ts.
 */

import type {
  BalanceSheetColumn,
  EarningsAdjustment,
  ForeignEntityTaxCategory,
  IncomeStatementAmounts,
} from "../../facts/index.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";

export interface IncomeStatementLines {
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
}

/* "a" less "b" when either is a number, blank when both are blank. */
const lessOrBlank = (first: number | undefined, second: number | undefined) =>
  first === undefined && second === undefined ? undefined : sum(first) - sum(second);

/*
 * Schedule C, one column (irs-8858-face-2025::sec::face-page-2::b01): line 3
 * "Gross profit (subtract line 2 from line 1)", line 10 "Total income (add
 * lines 3 through 9)". Line 14, "Net income (loss) per books", has no printed
 * arithmetic: it is line 10 less lines 11 and 12, plus line 13 (other
 * adjustments, below 0 for a decrease) (QUESTIONS.md).
 */
export function incomeStatementLines(amounts: IncomeStatementAmounts): IncomeStatementLines {
  const line1 = roundDollars(amounts.grossReceipts);
  const line2 = roundDollars(amounts.costOfGoodsSold);
  const line3 = lessOrBlank(line1, line2);
  const line4 = roundDollars(amounts.dividends);
  const line5 = roundDollars(amounts.interest);
  const line6 = roundDollars(amounts.rentsRoyaltiesLicenseFees);
  const line7 = roundDollars(amounts.services);
  const line8 = roundDollars(amounts.currencyGainLoss);
  const line9 = roundDollars(amounts.otherIncome);
  const line10 = sumOrBlank(line3, line4, line5, line6, line7, line8, line9);
  const line11 = roundDollars(amounts.deductions);
  const line12 = roundDollars(amounts.incomeTaxExpense);
  const line13 = roundDollars(amounts.otherAdjustments);
  const anyLine = [line10, line11, line12, line13].some((line) => line !== undefined);
  const line14 = anyLine ? sum(line10) - sum(line11) - sum(line12) + sum(line13) : undefined;
  return {
    line1,
    line2,
    line3,
    line4,
    line5,
    line6,
    line7,
    line8,
    line9,
    line10,
    line11,
    line12,
    line13,
    line14,
  };
}

export interface BalanceSheetLines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
}

/*
 * Schedule F, one column (face-page-2::b02): line 3 "Total assets" is lines 1
 * and 2; line 5, owner's equity, is total assets less liabilities, so line 6
 * "Total liabilities and owner's equity" equals line 3, as a balance sheet does.
 */
export function balanceSheetLines(column: BalanceSheetColumn): BalanceSheetLines {
  const line1 = roundDollars(column.currentAssets);
  const line2 = roundDollars(column.otherAssets);
  const line3 = line1 + line2;
  const line4 = roundDollars(column.liabilities);
  const line5 = line3 - line4;
  return { line1, line2, line3, line4, line5, line6: line4 + line5 };
}

export interface EarningsLines {
  line1: number;
  line2?: number;
  line3?: number;
  line4: number;
  line5?: number;
  line6: number;
}

/* One kind of the separate schedule's items, totaled and rounded once ("two totals", lines-2-and-3::b02). */
function adjustmentTotal(
  adjustments: ReadonlyArray<EarningsAdjustment>,
  kind: EarningsAdjustment["kind"],
): number | undefined {
  const items = adjustments.filter((item) => item.kind === kind);
  return items.length === 0 ? undefined : roundDollars(sum(...items.map((item) => item.amount)));
}

/*
 * Schedule H lines 1 to 6 (face-page-4::b01): line 4 "(line 1 plus line 2
 * minus line 3)", line 5 the DASTM gain or loss, line 6 "Combine lines 4 and 5".
 * Lines 2 and 3 are the two totals of the attached schedule of adjustments
 * (irs-8858-inst-2025::sec::lines-2-and-3::b01, b02).
 */
export function earningsLines(
  netIncome: number,
  adjustments: ReadonlyArray<EarningsAdjustment>,
  dastmGainLoss: number | undefined,
): EarningsLines {
  const line1 = roundDollars(netIncome);
  const line2 = adjustmentTotal(adjustments, "net_addition");
  const line3 = adjustmentTotal(adjustments, "net_subtraction");
  const line4 = line1 + sum(line2) - sum(line3);
  const line5 = roundDollars(dastmGainLoss);
  return { line1, line2, line3, line4, line5, line6: line4 + sum(line5) };
}

/* One Schedule J row in U.S. dollars: column (e), and the same amount in its category's column. */
export interface TaxRowDollars {
  dollars: number;
  category: ForeignEntityTaxCategory;
}

export interface TaxTotals {
  /* Column (e). */
  dollars?: number;
  /* Columns (f) to (i). */
  foreignBranch?: number;
  passive?: number;
  general?: number;
  other?: number;
}

const inCategory = (rows: ReadonlyArray<TaxRowDollars>, category: ForeignEntityTaxCategory) =>
  sumOrBlank(...rows.filter((row) => row.category === category).map((row) => row.dollars));

/*
 * Schedule J's "Totals" row: columns (e) to (i) add their rows, as the
 * instructions' filled-in example does (AA $10 and BB $30 give a total of 40 in
 * columns (e) and (h), irs-8858-inst-2025::sec::foreign-income-taxes-foreign-tax-credit-separate-categories::b01).
 */
export function taxTotals(rows: ReadonlyArray<TaxRowDollars>): TaxTotals {
  return {
    dollars: sumOrBlank(...rows.map((row) => row.dollars)),
    foreignBranch: inCategory(rows, "foreign_branch"),
    passive: inCategory(rows, "passive"),
    general: inCategory(rows, "general"),
    other: inCategory(rows, "other"),
  };
}
