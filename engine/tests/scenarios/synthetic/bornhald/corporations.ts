/*
 * Bornhald's two foreign corporations (README.md), as she states them from
 * their 2025 books: the Form 5471 fact of each (every Category 4 schedule
 * inside Form 5471). Cascadia keeps its books in Canadian dollars, and the
 * U.S. dollar amounts of its Schedules C and F are her accountant's
 * translation (federal/5471 decision 5471-1). The Hong Kong company keeps its
 * books in U.S. dollars. Made up.
 */

import type {
  CfcTestedItemValue,
  ForeignCorporationBalanceSheet,
  ForeignCorporationDistributionsFactValue,
  ForeignCorporationFactValue,
  ForeignCorporationIncomeStatement,
  ForeignCorporationOtherInformation,
  ForeignCorporationShareholderIncome,
  ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";

export const BORNHALD = {
  firstName: "Bornhald",
  lastName: "Ashcombe",
  ssn: "400-00-6038",
  street: "1180 Lakemont Drive NE",
  city: "Bellevue",
  state: "WA",
  zip: "98004",
};

const BORNHALD_ID = `${BORNHALD.firstName} ${BORNHALD.lastName}, ${BORNHALD.street}, ${BORNHALD.city}, ${BORNHALD.state} ${BORNHALD.zip}, ${BORNHALD.ssn}`;
const CORLAN_ID = "Corlan Ashcombe, 2207 SE Tibbetts Street, Portland, OR 97202, 400-00-6039";

const both = (functionalCurrency: number, usDollars: number) => ({ functionalCurrency, usDollars });
const balance = (beginning: number, end: number) => ({ beginning, end });

// Cascadia's Schedule C, in Canadian dollars and U.S. dollars.
const CASCADIA_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: both(4800000, 3433476),
  returnsAndAllowances: both(60000, 42918),
  costOfGoodsSold: both(3150000, 2253219),
  interest: both(18000, 12876),
  otherIncome: both(25000, 17883),
  compensation: both(640000, 457797),
  rentsPaid: both(120000, 85837),
  interestPaid: both(12600, 9013),
  depreciation: both(85000, 60801),
  taxes: both(30000, 21459),
  otherDeductions: both(210000, 150215),
  incomeTaxCurrent: both(130000, 92990),
};

// Cascadia's Schedule F, in U.S. dollars. Both columns balance.
const CASCADIA_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(310000, 509256),
  tradeReceivables: balance(520000, 566000),
  inventories: balance(690000, 712000),
  // The 2025 loan to the Hong Kong company is in other current assets at the end.
  otherCurrentAssets: balance(40000, 254592),
  depreciableAssets: balance(900000, 960000),
  accumulatedDepreciation: balance(300000, 360800),
  accountsPayable: balance(410000, 452000),
  otherCurrentLiabilities: balance(90000, 96000),
  // Corlan's 2025 loan.
  loansFromShareholders: balance(0, 143062),
  commonStock: balance(500000, 500000),
  // The end balance adds the year's income, $289,986 (Schedule C line 19 less line 21a).
  retainedEarnings: balance(1160000, 1449986),
};

// The Hong Kong company's Schedule C, in U.S. dollars only (its functional currency).
const HONG_KONG_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: { usDollars: 1240000 },
  costOfGoodsSold: { usDollars: 790000 },
  otherIncome: { usDollars: 61000 },
  compensation: { usDollars: 210000 },
  rentsPaid: { usDollars: 48000 },
  interestPaid: { usDollars: 12876 },
  depreciation: { usDollars: 9000 },
  otherDeductions: { usDollars: 95000 },
  incomeTaxCurrent: { usDollars: 22600 },
};

// The Hong Kong company's Schedule F. Both columns balance.
const HONG_KONG_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(180000, 486116),
  tradeReceivables: balance(150000, 171000),
  inventories: balance(220000, 236000),
  depreciableAssets: balance(60000, 60000),
  accumulatedDepreciation: balance(18000, 27000),
  accountsPayable: balance(95000, 101000),
  // The 2025 loan from Cascadia.
  otherLiabilities: balance(0, 214592),
  commonStock: balance(100000, 100000),
  // The end balance adds the year's income, $113,524.
  retainedEarnings: balance(397000, 510524),
};

/* Schedule G: every answer No but question 7 (both companies share a cost sharing arrangement). */
const otherInformation = (): ForeignCorporationOtherInformation => ({
  ownsForeignPartnershipInterest: false,
  ownsTrustInterest: false,
  ownsDisregardedEntitiesOrBranches: false,
  hasQbuWithOtherCurrency: false,
  baseErosionPaymentOrBenefit: false,
  section267ADisallowed: false,
  costSharingArrangement: true,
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
});

/* Schedule I: active business income only, so no subpart F or section 956 amount. */
const NO_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

const CASCADIA_SHARES = "Common shares, no par value";
const HONG_KONG_SHARES = "Ordinary shares";

/*
 * Cascadia Rigging Ltd.: a British Columbia maker of marine rigging. She owns
 * 60% and her brother Corlan, a U.S. citizen, owns 40%: a CFC that she
 * controls (Categories 4 and 5a).
 */
export const CASCADIA: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["4", "5a"],
  votingStockPercentage: 60,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Cascadia Rigging Ltd.",
  address: "4410 Marine Way, Burnaby, BC V5J 3H7, Canada",
  referenceId: "CASCADIA2016",
  country: "Canada",
  incorporationDate: "2016-03-08",
  principalPlaceOfBusiness: "Canada",
  businessActivityCode: "332900",
  businessActivity: "Marine rigging and hardware manufacturing",
  functionalCurrency: "CAD",
  booksCustodian: "Cascadia Rigging Ltd., 4410 Marine Way, Burnaby, BC, Canada",
  stockClasses: [{ description: CASCADIA_SHARES, sharesBeginning: 10000, sharesEnd: 10000 }],
  usShareholders: [
    {
      nameAddressAndId: BORNHALD_ID,
      holdings: [{ description: CASCADIA_SHARES, sharesBeginning: 6000, sharesEnd: 6000 }],
      subpartFPercentage: 60,
    },
    {
      nameAddressAndId: CORLAN_ID,
      holdings: [{ description: CASCADIA_SHARES, sharesBeginning: 4000, sharesEnd: 4000 }],
      subpartFPercentage: 40,
    },
  ],
  directShareholders: [
    {
      nameAddressAndId: BORNHALD_ID,
      holdings: [{ description: CASCADIA_SHARES, sharesBeginning: 6000, sharesEnd: 6000 }],
    },
    {
      nameAddressAndId: CORLAN_ID,
      holdings: [{ description: CASCADIA_SHARES, sharesBeginning: 4000, sharesEnd: 4000 }],
    },
  ],
  incomeStatement: CASCADIA_INCOME_STATEMENT,
  balanceSheet: CASCADIA_BALANCE_SHEET,
  otherInformation: otherInformation(),
  shareholderIncome: NO_SHAREHOLDER_INCOME,
};

/*
 * Ashcombe Trading (Hong Kong) Limited: her wholly owned sourcing company,
 * whose books are in U.S. dollars (Categories 4 and 5a).
 */
export const HONG_KONG: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["4", "5a"],
  votingStockPercentage: 100,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Ashcombe Trading (Hong Kong) Limited",
  address: "Unit 1907, 88 Hing Fat Street, Causeway Bay, Hong Kong",
  referenceId: "ASHCOMBEHK2020",
  country: "Hong Kong",
  incorporationDate: "2020-09-21",
  principalPlaceOfBusiness: "Hong Kong",
  businessActivityCode: "423990",
  businessActivity: "Marine hardware sourcing and wholesale",
  functionalCurrency: "USD",
  stockClasses: [{ description: HONG_KONG_SHARES, sharesBeginning: 1000, sharesEnd: 1000 }],
  usShareholders: [
    {
      nameAddressAndId: BORNHALD_ID,
      holdings: [{ description: HONG_KONG_SHARES, sharesBeginning: 1000, sharesEnd: 1000 }],
      subpartFPercentage: 100,
    },
  ],
  directShareholders: [
    {
      nameAddressAndId: BORNHALD_ID,
      holdings: [{ description: HONG_KONG_SHARES, sharesBeginning: 1000, sharesEnd: 1000 }],
    },
  ],
  incomeStatement: HONG_KONG_INCOME_STATEMENT,
  balanceSheet: HONG_KONG_BALANCE_SHEET,
  otherInformation: otherInformation(),
  shareholderIncome: NO_SHAREHOLDER_INCOME,
};

/*
 * Separate Schedule I-1 of each company, from the same books (README.md).
 * Neither has subpart F income, so no exclusion: line 1 is Schedule C line
 * 10 and line 5 is Schedule C lines 11 to 21a. No high-tax election.
 */

/*
 * Cascadia, in Canadian dollars. Line 1: 4,800,000 − 60,000 − 3,150,000 +
 * 18,000 + 25,000 = 1,633,000. Line 5: 1,097,600 of deductions and 130,000 of
 * income tax. Its interest income is the Hong Kong company's interest
 * (Schedule M line 11, column (d)): related-party interest that is not
 * foreign personal holding company income (section 954(c)(6)), so it stays
 * in tested income.
 */
export const CASCADIA_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 1633000,
  allocableDeductions: 1227600,
  testedForeignIncomeTaxes: 130000,
  /*
   * Schedule F lines 8a less 8b in dollars (600,000 at the start, 599,200 at
   * the end), a straight line through the four quarter closes, at 1.398.
   */
  specifiedTangibleProperty: [
    { adjustedBasis: 838520 },
    { adjustedBasis: 838241 },
    { adjustedBasis: 837961 },
    { adjustedBasis: 837682 },
  ],
  // Schedule C line 13 and line 5; none is qualified interest.
  interestExpense: 12600,
  interestIncome: 18000,
};

/*
 * The Hong Kong company, in U.S. dollars. Line 1: 1,240,000 − 790,000 +
 * 61,000 = 511,000. Line 5: 374,876 of deductions and 22,600 of income tax.
 */
export const HONG_KONG_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 511000,
  allocableDeductions: 397476,
  testedForeignIncomeTaxes: 22600,
  // Schedule F lines 8a less 8b (42,000 at the start, 33,000 at the end), on a straight line.
  specifiedTangibleProperty: [
    { adjustedBasis: 39750 },
    { adjustedBasis: 37500 },
    { adjustedBasis: 35250 },
    { adjustedBasis: 33000 },
  ],
  // Its interest to Cascadia (Schedule C line 13).
  interestExpense: 12876,
};

/*
 * Schedule A (Form 8992): her pro rata shares (Regulations section
 * 1.951A-1(d)). One class of stock, held all year: 60% of Cascadia's
 * Schedule I-1 dollars (line 6 $289,986, line 8 $599,500, line 10c $12,876,
 * line 9d $9,013), kept to the cent, and 100% of the Hong Kong company's
 * (line 6 $113,524, line 8 $36,375, line 9d $12,876).
 */
export const CASCADIA_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 173991.6,
  proRataShareOfQbai: 359700,
  proRataShareOfTestedInterestIncome: 7725.6,
  proRataShareOfTestedInterestExpense: 5407.8,
};

export const HONG_KONG_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 113524,
  proRataShareOfQbai: 36375,
  proRataShareOfTestedInterestExpense: 12876,
};

// Schedule R: neither company made a distribution in 2025 (its retained earnings grow by the year's income).
export const NO_DISTRIBUTIONS: ForeignCorporationDistributionsFactValue = { distributions: [] };
