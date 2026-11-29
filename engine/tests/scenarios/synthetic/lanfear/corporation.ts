/*
 * Kestrel Marine Components B.V.'s 2025 schedules inside Form 5471, as
 * Lanfear states them (README.md). Euro amounts are the books; the U.S.
 * dollar amounts are her adviser's GAAP translation (federal/5471 decision
 * 5471-1). Made up.
 */

import type {
  ForeignCorporationBalanceSheet,
  ForeignCorporationIncomeStatement,
  ForeignCorporationOtherInformation,
  ForeignCorporationShareholderIncome,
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
