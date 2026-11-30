/*
 * Corrib Outdoor Supply Limited's 2025 schedules, as Aeldra states them
 * (README.md). Euro amounts are the books; the U.S. dollar amounts are her
 * adviser's GAAP translation (federal/5471 decision 5471-1). Made up.
 */

import type {
  ForeignCorporationBalanceSheet,
  ForeignCorporationIncomeStatement,
  ForeignCorporationOtherInformation,
  ForeignCorporationSchedulePFactValue,
  ForeignCorporationShareholderIncome,
} from "../../../../src/facts/index.js";

const both = (functionalCurrency: number, usDollars: number) => ({ functionalCurrency, usDollars });

// Schedule C. Line 15 (depletion) has no amount.
export const CORRIB_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: both(640000, 723200),
  returnsAndAllowances: both(9000, 10170),
  costOfGoodsSold: both(445000, 502850),
  dividends: both(800, 904),
  interest: both(5200, 5876),
  grossRents: both(3000, 3390),
  grossRoyalties: both(1200, 1356),
  capitalAssetGainOrLoss: both(1600, 1808),
  currencyGainUnrealized: both(-600, -678),
  currencyGainRealized: both(400, 452),
  otherIncome: both(900, 1017),
  compensation: both(62000, 70060),
  rentsPaid: both(18000, 20340),
  royaltiesPaid: both(2000, 2260),
  interestPaid: both(3600, 4068),
  depreciation: both(7500, 8475),
  taxes: both(2700, 3051),
  otherDeductions: both(11000, 12430),
  unusualItems: both(-1500, -1695),
  incomeTaxCurrent: both(10700, 12091),
  incomeTaxDeferred: both(600, 678),
  // The translation adjustment exists only in dollars.
  translationAdjustments: both(0, 7150),
  otherComprehensiveIncome: both(1000, 1130),
  incomeTaxOnOtherComprehensiveIncome: both(125, 141),
};

const balance = (beginning: number, end: number) => ({ beginning, end });

// Schedule F, in U.S. dollars. Lines 7, 10a, 10b and 20a have no amount.
export const CORRIB_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(210000, 229207),
  tradeReceivables: balance(180000, 196500),
  badDebtAllowance: balance(6000, 7200),
  derivativeAssets: balance(3500, 2800),
  inventories: balance(240000, 251300),
  otherCurrentAssets: balance(12000, 14600),
  // The loan to Aeldra made in 2025: the section 956 amount on Schedule I line 2.
  loansToShareholders: balance(0, 15000),
  otherInvestments: balance(45000, 47500),
  depreciableAssets: balance(150000, 168000),
  accumulatedDepreciation: balance(60000, 76950),
  land: balance(85000, 85000),
  goodwill: balance(30000, 30000),
  organizationCosts: balance(4000, 4000),
  otherIntangibles: balance(18000, 18000),
  accumulatedAmortization: balance(9000, 11600),
  otherAssets: balance(6500, 5900),
  accountsPayable: balance(140000, 152300),
  otherCurrentLiabilities: balance(38000, 41500),
  derivativeLiabilities: balance(2000, 1600),
  loansFromShareholders: balance(50000, 40000),
  otherLiabilities: balance(21000, 19500),
  commonStock: balance(100000, 100000),
  paidInCapital: balance(150000, 150000),
  retainedEarnings: balance(413000, 472157),
  treasuryStock: balance(5000, 5000),
};

// Schedule G: every answer "No" but 18a (the loan to her bears interest within the safe-haven range).
export const CORRIB_OTHER_INFORMATION: ForeignCorporationOtherInformation = {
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
 * Schedule I, from her adviser's Worksheet A (lines 53 and 57) and Worksheet B
 * (line 19). The loan draws on earnings from before she bought the company.
 * Line 6, the exchange gain on a 2025 distribution of her 2024 subpart F
 * income, is separate Schedule P's (CORRIB_SCHEDULE_P), so it is not stated here.
 */
export const CORRIB_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  foreignPersonalHoldingCompanyIncome: 6250,
  foreignBaseCompanySalesIncome: 84600,
  section956Amount: 15000,
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Separate Schedule P, general category: her section 951(a)(1)(A) PTEP
 * (group (j), column (e)(x)) from her 2024 subpart F income, €90,000 with a
 * dollar basis of $97,407, and this year's inclusions of lines 1e and 1f
 * ($90,850; €80,493 at the 2025 average of 0.886). On June 30 Corrib paid her
 * €6,755 of the 2024 PTEP, with a basis of $7,311. Schedule I line 6 is the
 * gain at that day's spot rate (Federal Reserve H.10): 7,950.64 − 7,311 =
 * 639.64, so $640.
 */
export const CORRIB_SCHEDULE_P: ForeignCorporationSchedulePFactValue = {
  categories: [
    {
      code: "GEN",
      functionalCurrency: { beginningBalance: { j: 90000 }, reclassifiedFrom959c3: { j: 80493 } },
      usDollars: { beginningBalance: { j: 97407 }, reclassifiedFrom959c3: { j: 90850 } },
      distributions: [
        { group: "j", date: "2025-06-30", functionalCurrency: 6755, dollarBasis: 7311 },
      ],
    },
  ],
};
