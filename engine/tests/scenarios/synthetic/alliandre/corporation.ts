/*
 * Kaasveld Precisie B.V.'s 2025 answers, as Alliandre states them from the
 * income schedules the company sends its U.S. shareholders (README.md). Euro
 * amounts are the company's; the shares of Schedule A (Form 8992) are hers,
 * from her adviser. Made up.
 */

import type {
  CfcTestedItemValue,
  ForeignCorporationShareholderIncome,
  ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";

/* Schedule I: no subpart F income, no section 956 amount, no dividend. */
export const KAASVELD_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Separate Schedule I-1, in euros: all of its income is tested income (no
 * exclusion on lines 2a to 2e). Line 6 is 4,200,000 − 3,180,000 = 1,020,000.
 */
export const KAASVELD_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 4200000,
  allocableDeductions: 3180000,
  testedForeignIncomeTaxes: 255000,
  specifiedTangibleProperty: [
    { adjustedBasis: 2100000 },
    { adjustedBasis: 2140000 },
    { adjustedBasis: 2180000 },
    { adjustedBasis: 2220000 },
  ],
  // Its bank loan's interest; none is qualified interest expense.
  interestExpense: 90000,
  interestIncome: 12000,
};

/*
 * Schedule A (Form 8992): only her pro rata shares (Regulations section
 * 1.951A-1(d)), 15% of the Schedule I-1 dollars: 15% of line 6 $1,151,242,
 * line 8 $2,437,923, line 10c $13,544 and line 9d $101,580. The name, the
 * reference ID and line 6 come from her Form 5471 and its Schedule I-1.
 */
export const KAASVELD_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 172686,
  proRataShareOfQbai: 365688,
  proRataShareOfTestedInterestIncome: 2032,
  proRataShareOfTestedInterestExpense: 15237,
};
