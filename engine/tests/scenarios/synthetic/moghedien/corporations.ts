/*
 * Moghedien's two companies (README.md), as she states them from their 2025
 * books and her adviser's work. Every name and amount is made up. The
 * functional currency amounts are the books; the U.S. dollar columns of
 * Schedules C and F are her adviser's translation (federal/5471 decision
 * 5471-1). The Schedule I-1 answers are in each company's own currency: the
 * engine converts lines 6 through 10c at the IRS 2025 yearly average.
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
const balance = (beginning: number, end: number) => ({ beginning, end });

// Schedule G: every answer "No" for both companies.
export const ALL_NO_OTHER_INFORMATION: ForeignCorporationOtherInformation = {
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

/* Kestrel Instruments Pte. Ltd. (Singapore, SGD). Schedule C line 10 is Schedule I-1 line 1. */
export const KESTREL_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: both(8950000, 6847743),
  returnsAndAllowances: both(50000, 38256),
  costOfGoodsSold: both(6330000, 4843152),
  // Interest on its loan to Brightwater.
  interest: both(18500, 14155),
  // Rent from the warehouse it owns in Tacoma, Washington.
  grossRents: both(120000, 91813),
  // Royalties from licensees in Japan.
  grossRoyalties: both(95000, 72686),
  otherIncome: both(56500, 43229),
  compensation: both(1100000, 841622),
  rentsPaid: both(180000, 137720),
  interestPaid: both(64000, 48967),
  depreciation: both(150000, 114767),
  taxes: both(41000, 31370),
  otherDeductions: both(560000, 428462),
  incomeTaxCurrent: both(120000, 91813),
};

export const KESTREL_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(410000, 753497),
  tradeReceivables: balance(620000, 690000),
  inventories: balance(880000, 910000),
  // The loan to Brightwater, a related person.
  loansToShareholders: balance(150000, 230000),
  depreciableAssets: balance(1300000, 1390000),
  accumulatedDepreciation: balance(340000, 455000),
  land: balance(210000, 210000),
  accountsPayable: balance(540000, 575000),
  otherCurrentLiabilities: balance(160000, 170000),
  otherLiabilities: balance(900000, 860000),
  commonStock: balance(500000, 500000),
  retainedEarnings: balance(1130000, 1623497),
};

/* Schedule I: the foreign base company sales income of Worksheet A line 57, in U.S. dollars. */
export const KESTREL_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  foreignBaseCompanySalesIncome: 114767,
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Schedule I-1 for Kestrel, in Singapore dollars: a tested income CFC.
 * Line 1 is Schedule C line 10. The exclusions: the Tacoma rent, effectively
 * connected by election (2a); the resale of lenses bought from Brightwater,
 * foreign base company sales income (2b); the Japanese royalties, taxed above
 * 18.9% and excluded by the high-tax exception (2c). Line 5 is the part of
 * Schedule C line 18 allocable to line 4.
 */
export const KESTREL_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 2860000,
  effectivelyConnectedIncome: 120000,
  subpartFIncome: 210000,
  highTaxExceptionIncome: 95000,
  allocableDeductions: 1965000,
  testedForeignIncomeTaxes: 79900,
  specifiedTangibleProperty: [
    { adjustedBasis: 1240000 },
    { adjustedBasis: 1212000 },
    { adjustedBasis: 1288000 },
    { adjustedBasis: 1260000 },
  ],
  // Its bank loan's interest; none is qualified interest expense.
  interestExpense: 64000,
  // Brightwater's interest: excluded from foreign personal holding company income by the related-party look-through.
  interestIncome: 18500,
};

/* Brightwater Lens Works Ltd (England, GBP). Schedule C line 10 is Schedule I-1 line 1. */
export const BRIGHTWATER_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: both(1180000, 1554677),
  costOfGoodsSold: both(776800, 1023452),
  // Interest on a small holding of UK government bonds.
  interest: both(3200, 4216),
  otherIncome: both(3600, 4743),
  compensation: both(310000, 408432),
  rentsPaid: both(62000, 81686),
  // Its bank loan and the loan from Kestrel.
  interestPaid: both(45000, 59289),
  depreciation: both(48000, 63241),
  taxes: both(9000, 11858),
  otherDeductions: both(51000, 67194),
};

export const BRIGHTWATER_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(95000, 38484),
  tradeReceivables: balance(160000, 150000),
  inventories: balance(210000, 205000),
  depreciableAssets: balance(520000, 560000),
  accumulatedDepreciation: balance(110000, 160000),
  accountsPayable: balance(120000, 130000),
  // The loan from Kestrel, a related person.
  loansFromShareholders: balance(150000, 230000),
  otherLiabilities: balance(420000, 400000),
  commonStock: balance(300000, 300000),
  retainedEarnings: balance(-115000, -266516),
};

// Schedule I: no subpart F income, no section 956 amount, no distribution.
export const BRIGHTWATER_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Schedule I-1 for Brightwater, in pounds: a tested loss CFC. The bond
 * interest is passive category income in line 6 (the code PAS). No
 * exclusions. Its QBAI as if it had tested income is the average of the
 * four quarter closes, and 10% of it is line 9c.
 */
export const BRIGHTWATER_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: true,
  grossIncome: 410000,
  allocableDeductions: 525000,
  specifiedTangibleProperty: [
    { adjustedBasis: 300000 },
    { adjustedBasis: 320000 },
    { adjustedBasis: 340000 },
    { adjustedBasis: 360000 },
  ],
  interestExpense: 45000,
  interestIncome: 3200,
};

/*
 * Schedule A (Form 8992): her pro rata shares (Regulations section
 * 1.951A-1(d)). She owns all the stock of each company for the whole year,
 * so each share is 100% of the Schedule I-1 dollars. The name, the EIN or
 * reference ID and line 6 come from her Forms 5471 and their Schedules I-1.
 * Kestrel, a tested income CFC: line 6 $359,602, line 8 $956,389, line 10c
 * $14,155, line 9d $48,967.
 */
export const KESTREL_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 359602,
  proRataShareOfQbai: 956389,
  proRataShareOfTestedInterestIncome: 14155,
  proRataShareOfTestedInterestExpense: 48967,
};

/* Brightwater, a tested loss CFC: line 6 −$151,515, line 9c $43,478, line 10c $4,216, line 9d $15,810. */
export const BRIGHTWATER_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 151515,
  proRataShareOfTestedLossQbai: 43478,
  proRataShareOfTestedInterestIncome: 4216,
  proRataShareOfTestedInterestExpense: 15810,
};
