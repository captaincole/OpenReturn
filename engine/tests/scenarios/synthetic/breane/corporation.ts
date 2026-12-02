/*
 * Harrowgate Timber Products Ltd's 2025 schedules, as Breane states them
 * (README.md). Pound amounts are the books; the U.S. dollar amounts of
 * Schedules C and F are her adviser's GAAP translation (federal/5471 decision
 * 5471-1). Schedule P is her own PTEP accounts. Made up.
 */

import type {
  CfcTestedItemValue,
  ForeignCorporationBalanceSheet,
  ForeignCorporationIncomeStatement,
  ForeignCorporationOtherInformation,
  ForeignCorporationSchedulePFactValue,
  ForeignCorporationShareholderIncome,
  ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";

const both = (functionalCurrency: number, usDollars: number) => ({ functionalCurrency, usDollars });

// Schedule C.
export const HARROWGATE_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: both(820000, 1080000),
  costOfGoodsSold: both(560000, 737600),
  interest: both(16000, 21080),
  compensation: both(98000, 129100),
  depreciation: both(12000, 15800),
  otherDeductions: both(41000, 54000),
  incomeTaxCurrent: both(25000, 32930),
};

const balance = (beginning: number, end: number) => ({ beginning, end });

// Schedule F, in U.S. dollars.
export const HARROWGATE_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(260000, 240300),
  tradeReceivables: balance(150000, 171000),
  inventories: balance(205000, 223400),
  // The loan to Breane in 2025: the section 956 amount that reclassifies PTEP (Schedule P line 9).
  loansToShareholders: balance(0, 10978),
  otherInvestments: balance(120000, 141000),
  depreciableAssets: balance(180000, 190000),
  accumulatedDepreciation: balance(70000, 85800),
  accountsPayable: balance(95000, 102600),
  otherCurrentLiabilities: balance(30000, 34500),
  commonStock: balance(50000, 50000),
  retainedEarnings: balance(670000, 703778),
};

// Schedule G: every answer "No" but 18a (the loan to her bears interest within the safe-haven range).
export const HARROWGATE_OTHER_INFORMATION: ForeignCorporationOtherInformation = {
  ownsForeignPartnershipInterest: false,
  ownsTrustInterest: false,
  ownsDisregardedEntitiesOrBranches: false,
  hasQbuWithOtherCurrency: false,
  baseErosionPaymentOrBenefit: false,
  section267ADisallowed: false,
  costSharingArrangement: false,
  triangularReorganizationStock: false,
  section367dIntangibles: false,
  expatriatedForeignSubsidiary: false,
  reportableTransaction: false,
  section901mDisqualifiedTax: false,
  section909Taxes: false,
  line14Yes: false,
  section163jDisallowed: false,
  section163jCarryforward: false,
  extraordinaryReduction: false,
  safeHavenLoanWithinRange: true,
  safeHavenLoanOutsideRange: false,
  topUpTaxPaid: false,
  section304Transaction: false,
};

/*
 * Schedule I. Lines 1e and 1f are this year's subpart F inclusions, the same
 * dollars as Schedule P Part II line 7, column (j), of the passive and the
 * general category (£16,000 and £50,000 at the IRS 2025 average of 0.759).
 * The loan draws on her section 959(c)(2) PTEP, so it is no inclusion: line 2
 * is absent. Line 6 is Schedule P's section 986(c) gain (README.md): the
 * engine reads it from HARROWGATE_SCHEDULE_P, so it is not stated here.
 */
export const HARROWGATE_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  foreignPersonalHoldingCompanyIncome: 21080,
  foreignBaseCompanySalesIncome: 65876,
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Schedule P, two separate categories. Pounds in Part I; her dollar basis in
 * Part II: the 965 groups at the December 31, 2017 rate, the others at the
 * average rate of the year of each inclusion. Each distribution's dollar
 * basis is her adviser's figure: the whole basis of each group the
 * distribution empties, and a proportional share of the section 965(a) group
 * (£10,000 of £30,000 is $13,517 of $40,551). The loan's reclassification
 * moves £8,000 of the remaining £20,000 of that group, with $10,814 of its
 * $27,034 basis.
 */
export const HARROWGATE_SCHEDULE_P: ForeignCorporationSchedulePFactValue = {
  categories: [
    {
      code: "GEN",
      functionalCurrency: {
        beginningBalance: {
          a: 6000,
          b: 2000,
          c: 9000,
          d: 3000,
          f: 30000,
          g: 12000,
          h: 25000,
          j: 70000,
        },
        beginningAdjustments: { j: -500 },
        reclassifiedFrom959c3: { j: 50000 },
        reclassifiedTo959c1: { f: -8000, a: 8000 },
        adjustmentsAfterInclusions: { h: -300 },
      },
      usDollars: {
        beginningBalance: {
          a: 8110,
          b: 2703,
          c: 11700,
          d: 3780,
          f: 40551,
          g: 16220,
          h: 31750,
          j: 89600,
        },
        beginningAdjustments: { j: -640 },
        reclassifiedFrom959c3: { j: 65876 },
        reclassifiedTo959c1: { f: -10814, a: 10814 },
        adjustmentsAfterInclusions: { h: -381 },
      },
      // £30,000 on June 30: all of the section 959(c)(1) groups first, then section 965(a) PTEP (IRC 959(c)).
      distributions: [
        { group: "a", date: "2025-06-30", functionalCurrency: 6000, dollarBasis: 8110 },
        { group: "b", date: "2025-06-30", functionalCurrency: 2000, dollarBasis: 2703 },
        { group: "c", date: "2025-06-30", functionalCurrency: 9000, dollarBasis: 11700 },
        { group: "d", date: "2025-06-30", functionalCurrency: 3000, dollarBasis: 3780 },
        { group: "f", date: "2025-06-30", functionalCurrency: 10000, dollarBasis: 13517 },
      ],
      section965: { inclusionAmount: 60000, deductionAmount: 33420 },
    },
    {
      code: "PAS",
      functionalCurrency: {
        beginningBalance: { c: 2000, h: 4000, j: 15000 },
        reclassifiedFrom959c3: { j: 16000 },
      },
      usDollars: {
        beginningBalance: { c: 2560, h: 5100, j: 19500 },
        reclassifiedFrom959c3: { j: 21080 },
      },
      // £2,000 on September 30, out of the section 959(c)(1) group.
      distributions: [
        { group: "c", date: "2025-09-30", functionalCurrency: 2000, dollarBasis: 2560 },
      ],
    },
  ],
};

/*
 * Separate Schedule I-1, in pounds, from the same books (README.md). Line 1
 * is Schedule C line 10: 820,000 − 560,000 + 16,000 = 276,000. Line 2b is the
 * gross income behind Schedule I's subpart F income: the interest of
 * Schedule C line 5 (£16,000, all passive income, with no deduction, as
 * Schedule I line 1e says) and the part of the gross profit that is foreign
 * base company sales income. The sales income nets £50,000 (line 1f), and
 * the deductions and tax of lines 11 to 21a (176,000) fall on the gross
 * profit (260,000) by gross income, so its gross is 50,000 × 260,000 /
 * 84,000 = 154,762, with 104,762 of deductions. Line 5 is the rest: 176,000
 * − 104,762 = 71,238. No high-tax election.
 */
export const HARROWGATE_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 276000,
  subpartFIncome: 170762,
  allocableDeductions: 71238,
  // Line 21a by the same gross income: 25,000 × 105,238 / 260,000.
  testedForeignIncomeTaxes: 10119,
  /*
   * Schedule F lines 8a less 8b in dollars (110,000 at the start, 104,200 at
   * the end), a straight line through the four quarter closes, at 0.759.
   * The property also makes the sales income, so only its dual use ratio
   * counts (irs-5471-inst-2025::sec::line-8-2::b02): the tested part of the
   * gross profit, 105,238 / 260,000.
   */
  specifiedTangibleProperty: [
    { adjustedBasis: 33348 },
    { adjustedBasis: 32903 },
    { adjustedBasis: 32457 },
    { adjustedBasis: 32012 },
  ],
};

/*
 * Schedule A (Form 8992): her pro rata shares (Regulations section
 * 1.951A-1(d)). She owns all of the stock for the whole year, so each share
 * is 100% of the Schedule I-1 dollars: line 6 $44,796 and line 8 $43,057.
 */
export const HARROWGATE_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 44796,
  proRataShareOfQbai: 43057,
};
