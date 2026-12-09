/*
 * Kestrel Marine Components B.V.'s 2025 schedules inside Form 5471, as
 * Lanfear states them (README.md). Euro amounts are the books; the U.S.
 * dollar amounts are her adviser's GAAP translation (federal/5471 decision
 * 5471-1). Made up.
 */

import type {
  CfcTestedItemValue,
  ForeignCorporationBalanceSheet,
  ForeignCorporationIncomeStatement,
  ForeignCorporationOtherInformation,
  ForeignCorporationShareholderIncome,
  ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";

const both = (functionalCurrency: number, usDollars: number) => ({ functionalCurrency, usDollars });

// Schedule C: only the lines with an amount. The profit before tax (line 19, EUR 1,936,000) is about the Dutch tax base of Schedule E.
export const KESTREL_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: both(3924000, 4428890),
  costOfGoodsSold: both(1500000, 1693000),
  interest: both(96000, 108350),
  compensation: both(410000, 462750),
  rentsPaid: both(84000, 94810),
  depreciation: both(52000, 58690),
  otherDeductions: both(38000, 42890),
  incomeTaxCurrent: both(452000, 510160),
};

const balance = (beginning: number, end: number) => ({ beginning, end });

// Schedule F, in U.S. dollars. Retained earnings grow by the year's net income ($1,674,940) less a $340,000 distribution.
export const KESTREL_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(640000, 1962430),
  tradeReceivables: balance(410000, 436800),
  inventories: balance(520000, 548900),
  investmentInSubsidiaries: balance(380000, 380000),
  depreciableAssets: balance(610000, 655000),
  accumulatedDepreciation: balance(190000, 248690),
  accountsPayable: balance(330000, 351200),
  otherCurrentLiabilities: balance(96000, 104300),
  commonStock: balance(200000, 200000),
  retainedEarnings: balance(1744000, 3078940),
};

// Schedule G: every answer "No" but 12 and 13 (Part III of Schedule E has a section 901(m) tax and a suspended tax).
export const KESTREL_OTHER_INFORMATION: ForeignCorporationOtherInformation = {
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
  section901mDisqualifiedTax: true,
  section909Taxes: true,
  line14Yes: false,
  section163jDisallowed: false,
  section163jCarryforward: false,
  extraordinaryReduction: false,
  safeHavenLoanWithinRange: false,
  safeHavenLoanOutsideRange: false,
  topUpTaxPaid: false,
  section304Transaction: false,
};

// Schedule I, from her adviser's Worksheet A (lines 53 and 57).
export const KESTREL_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  foreignPersonalHoldingCompanyIncome: 68500,
  foreignBaseCompanySalesIncome: 112400,
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Separate Schedule I-1, in euros, from the same books (README.md). Line 1 is
 * Schedule C line 10: 3,924,000 − 1,500,000 + 96,000 = 2,520,000. Schedule I's
 * subpart F income is EUR 160,277 at the 0.886 average (60,691 passive,
 * 99,586 sales). Line 2b is its gross: the interest of Schedule C line 5
 * (96,000) and the gross of the sales income, 176,368. The deductions that
 * belong to it are the income tax that is not the tested group's (452,000 −
 * 382,400 = 69,600, Schedule E) and the sales income's share of lines 11 to 20
 * by gross profit (584,000 × 176,368 / 2,424,000 = 42,491): 96,000 + 176,368
 * − 160,277 = 112,091. Line 5 is the rest: 584,000 − 42,491 + 382,400. No
 * high-tax election.
 */
export const KESTREL_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 2520000,
  subpartFIncome: 272368,
  allocableDeductions: 923909,
  // The Dutch corporate tax of the tested group (Schedule E, GEN, Section 1 line 1).
  testedForeignIncomeTaxes: 382400,
  /*
   * Schedule F lines 8a less 8b in dollars (420,000 at the start, 406,310 at
   * the end), a straight line through the four quarter closes, at 0.886.
   * The property also makes the sales income, so only its dual use ratio
   * counts (irs-5471-inst-2025::sec::line-8-2::b02): the tested part of the
   * gross profit, 2,247,632 / 2,424,000.
   */
  specifiedTangibleProperty: [
    { adjustedBasis: 342233 },
    { adjustedBasis: 339421 },
    { adjustedBasis: 336610 },
    { adjustedBasis: 333798 },
  ],
};

/*
 * Schedule A (Form 8992): her pro rata shares (Regulations section
 * 1.951A-1(d)). She owns all of the stock for the whole year, so each share
 * is 100% of the Schedule I-1 dollars: line 6 $1,493,707 and line 8 $381,422.
 */
export const KESTREL_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 1493707,
  proRataShareOfQbai: 381422,
};
