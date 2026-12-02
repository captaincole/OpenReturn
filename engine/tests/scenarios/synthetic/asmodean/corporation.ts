/*
 * Brennholz Keramik GmbH's 2025 schedules, as Asmodean states them
 * (README.md). Euro amounts are the books, kept in U.S. GAAP; the U.S. dollar
 * amounts of Schedules C and F are his adviser's GAAP translation (federal/5471
 * decision 5471-1). Schedule H is his adviser's E&P work. Made up.
 */

import type {
  CfcTestedItemValue,
  ForeignCorporationBalanceSheet,
  ForeignCorporationEarningsAndProfitsValue,
  ForeignCorporationIncomeStatement,
  ForeignCorporationOtherInformation,
  ForeignCorporationShareholderIncome,
  ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";

const both = (functionalCurrency: number, usDollars: number) => ({ functionalCurrency, usDollars });

// Schedule C. Lines 6a, 12b, 15, 20 and 23b have no amount. Line 22 is EUR 96,500.
export const BRENNHOLZ_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: both(820000, 926600),
  returnsAndAllowances: both(12000, 13560),
  costOfGoodsSold: both(498000, 562740),
  dividends: both(1500, 1695),
  interest: both(4200, 4746),
  grossRoyalties: both(6000, 6780),
  capitalAssetGainOrLoss: both(9500, 10735),
  currencyGainUnrealized: both(1200, 1356),
  currencyGainRealized: both(-700, -791),
  otherIncome: both(2300, 2599),
  compensation: both(118000, 133340),
  rentsPaid: both(36000, 40680),
  interestPaid: both(5400, 6102),
  depreciation: both(22000, 24860),
  taxes: both(3100, 3503),
  otherDeductions: both(17500, 19775),
  incomeTaxCurrent: both(33000, 37290),
  incomeTaxDeferred: both(2500, 2825),
  // The translation adjustment exists only in dollars.
  translationAdjustments: both(0, 5400),
};

const balance = (beginning: number, end: number) => ({ beginning, end });

// Schedule F, in U.S. dollars. Both columns balance.
export const BRENNHOLZ_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(185000, 241900),
  tradeReceivables: balance(142000, 150500),
  badDebtAllowance: balance(4000, 4500),
  inventories: balance(210000, 221000),
  otherCurrentAssets: balance(9000, 9500),
  depreciableAssets: balance(380000, 402000),
  accumulatedDepreciation: balance(150000, 174860),
  depletableAssets: balance(40000, 40000),
  accumulatedDepletion: balance(6000, 6800),
  land: balance(95000, 95000),
  otherAssets: balance(4000, 4100),
  accountsPayable: balance(96000, 102000),
  otherCurrentLiabilities: balance(41000, 44600),
  otherLiabilities: balance(28000, 26000),
  commonStock: balance(50000, 50000),
  paidInCapital: balance(200000, 200000),
  retainedEarnings: balance(490000, 555240),
};

// Schedule G: every answer "No".
export const BRENNHOLZ_OTHER_INFORMATION: ForeignCorporationOtherInformation = {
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
  safeHavenLoanWithinRange: false,
  safeHavenLoanOutsideRange: false,
  topUpTaxPaid: false,
  section304Transaction: false,
};

// Schedule I, from his adviser's Worksheet A line 53: the passive income is foreign personal holding company income.
export const BRENNHOLZ_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  foreignPersonalHoldingCompanyIncome: 9520,
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Separate Schedule H. The books are kept in U.S. GAAP, so line 1 is Schedule
 * C line 22 (no foreign book income stated). Each adjustment is the net of
 * its line: above 0 adds, below 0 subtracts.
 */
export const BRENNHOLZ_EARNINGS_AND_PROFITS: ForeignCorporationEarningsAndProfitsValue = {
  adjustments: {
    capitalGains: -2800, // the E&P basis of the sold kiln is higher than the book basis
    depreciation: 4600, // book depreciation above the E&P straight-line amount
    depletion: 450, // the clay pit: cost depletion below the book charge
    investmentAllowance: 3000, // a German investment allowance taken in the books
    statutoryReserves: 5000, // a charge to the statutory reserve
    inventory: -1900, // section 263A costs kept in inventory
    incomeTaxes: 2500, // the deferred tax expense of Schedule C line 21b
    currencyGains: -1200, // the unrealized gain of Schedule C line 8a
    other: 750, // a stock compensation accrual (attached statement)
  },
  passiveCategory: 8400,
  section901jCategory: [
    { countryCode: "SY", amount: 1300 },
    { countryCode: "IR", amount: 650 },
  ],
};

/*
 * Separate Schedule I-1, in euros, from the same books (README.md). Line 1 is
 * Schedule C line 10, EUR 334,000. Line 2b is the gross income of the
 * foreign personal holding company income of Schedule I line 1e: the
 * dividends, interest, royalties and net currency gain of Schedule C lines 4,
 * 5, 6b and 8 (1,500 + 4,200 + 6,000 + 500). Line 1e, $9,520, is EUR 8,435 at
 * the 0.886 average, so EUR 3,765 of deductions belong to that income: its
 * share of the tax (33,000 × 12,200 / 334,000 = 1,205) and 2,560 of other
 * costs. Line 5 is the rest of Schedule C lines 11 to 21a: 202,000 + 33,000 −
 * 3,765. The deferred tax of line 21b is a book entry, not a tax paid or
 * accrued, so it is no deduction. No high-tax election.
 */
export const BRENNHOLZ_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 334000,
  subpartFIncome: 12200,
  allocableDeductions: 231235,
  // Schedule C line 21a less the 1,205 that belongs to the passive income.
  testedForeignIncomeTaxes: 31795,
  /*
   * Schedule F lines 8a less 8b in dollars (230,000 at the start, 227,140 at
   * the end), a straight line through the four quarter closes, at 0.886. The
   * clay pit (depletion) and the land are not depreciable property.
   */
  specifiedTangibleProperty: [
    { adjustedBasis: 203147 },
    { adjustedBasis: 202513 },
    { adjustedBasis: 201880 },
    { adjustedBasis: 201246 },
  ],
  // Schedule C line 13; none is qualified interest expense. Its interest income is in line 2b.
  interestExpense: 5400,
};

/*
 * Schedule A (Form 8992): his pro rata shares (Regulations section
 * 1.951A-1(d)). He owns all of the stock for the whole year, so each share is
 * 100% of the Schedule I-1 dollars: line 6 $102,218, line 8 $228,213 and
 * line 9d $6,095.
 */
export const BRENNHOLZ_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 102218,
  proRataShareOfQbai: 228213,
  proRataShareOfTestedInterestExpense: 6095,
};
