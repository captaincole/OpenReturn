/*
 * Zeewind Instrumenten B.V.'s 2025 answers, as Pelivar states them from its
 * books (README.md). Euro amounts are the books; the U.S. dollar amounts are
 * her adviser's translation (federal/5471 decision 5471-1). Made up.
 */

import type {
  CfcTestedItemValue,
  ForeignCorporationBalanceSheet,
  ForeignCorporationDistributionsFactValue,
  ForeignCorporationIncomeStatement,
  ForeignCorporationOtherInformation,
  ForeignCorporationSchedulePFactValue,
  ForeignCorporationShareholderIncome,
  ForeignCorporationTestedIncomeValue,
} from "../../../../src/facts/index.js";

const both = (functionalCurrency: number, usDollars: number) => ({ functionalCurrency, usDollars });

// Schedule C: an instrument maker's active income, no subpart F income.
export const ZEEWIND_INCOME_STATEMENT: ForeignCorporationIncomeStatement = {
  grossReceipts: both(1850000, 2090500),
  returnsAndAllowances: both(12000, 13560),
  costOfGoodsSold: both(1180000, 1333400),
  interest: both(4000, 4520),
  compensation: both(240000, 271200),
  rentsPaid: both(36000, 40680),
  depreciation: both(28000, 31640),
  taxes: both(9000, 10170),
  otherDeductions: both(41000, 46330),
  incomeTaxCurrent: both(63000, 71190),
};

const balance = (beginning: number, end: number) => ({ beginning, end });

// Schedule F, in U.S. dollars. Retained earnings fall by the year's distributions.
export const ZEEWIND_BALANCE_SHEET: ForeignCorporationBalanceSheet = {
  cash: balance(520000, 441600),
  tradeReceivables: balance(310000, 334000),
  inventories: balance(420000, 452000),
  depreciableAssets: balance(380000, 410000),
  accumulatedDepreciation: balance(120000, 151640),
  land: balance(150000, 150000),
  accountsPayable: balance(230000, 248000),
  otherCurrentLiabilities: balance(60000, 64000),
  commonStock: balance(200000, 200000),
  paidInCapital: balance(300000, 300000),
  retainedEarnings: balance(870000, 823960),
};

// Schedule G: every answer "No".
export const ZEEWIND_OTHER_INFORMATION: ForeignCorporationOtherInformation = {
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

/*
 * Schedule I: no subpart F income in 2025. Line 6, the exchange gain on the
 * year's distributions of her earlier-taxed earnings (section 986(c)), is
 * separate Schedule P's (ZEEWIND_SCHEDULE_P), so it is not stated here.
 */
export const ZEEWIND_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Schedule R: the four cash distributions of 2025, to both shareholders, split
 * by code section from the company's E&P and PTEP accounts. Pelivar's 60% share
 * is out of her PTEP; Harbor Gauge's 40% share is a section 245A dividend, and
 * in June partly a hybrid dividend under section 301(c)(1). The year's earnings
 * (Schedule C line 22: €245,000) and the earlier years' (retained earnings)
 * cover every distribution (section 316(a)), so no part is a return of basis.
 */
export const ZEEWIND_DISTRIBUTIONS: ForeignCorporationDistributionsFactValue = {
  distributions: [
    {
      date: "2025-03-31",
      money: 100000,
      parts: [
        { treatment: "ptep_section_959a", amount: 60000 },
        { treatment: "dividend_section_245a", amount: 40000 },
      ],
    },
    {
      date: "2025-06-30",
      money: 50000,
      parts: [
        { treatment: "ptep_section_959a", amount: 30000 },
        { treatment: "dividend_section_245a", amount: 12000 },
        { treatment: "dividend_section_301c1", amount: 8000 },
      ],
    },
    {
      date: "2025-09-30",
      money: 25000,
      parts: [
        { treatment: "ptep_section_959a", amount: 15000 },
        { treatment: "dividend_section_245a", amount: 10000 },
      ],
    },
    {
      date: "2025-12-15",
      money: 80000,
      parts: [
        { treatment: "ptep_section_959a", amount: 48000 },
        { treatment: "dividend_section_245a", amount: 32000 },
      ],
    },
  ],
};

/*
 * Separate Schedule P, general category: her section 951(a)(1)(A) PTEP
 * (group (j), column (e)(x)), €153,000 at the start of the year, all of it
 * distributed: her 60% share of each Schedule R distribution. The dollar
 * basis of each part is her adviser's figure from the years of her
 * inclusions. Schedule I line 6 is the gain at each day's spot rate (Federal
 * Reserve H.10): 64,776.00 − 64,200 + 35,310.00 − 34,900 + 17,602.50 −
 * 17,400 + 56,428.80 − 55,767 = 1,850.30, so $1,850.
 */
export const ZEEWIND_SCHEDULE_P: ForeignCorporationSchedulePFactValue = {
  categories: [
    {
      code: "GEN",
      functionalCurrency: { beginningBalance: { j: 153000 } },
      usDollars: { beginningBalance: { j: 172267 } },
      distributions: [
        { group: "j", date: "2025-03-31", functionalCurrency: 60000, dollarBasis: 64200 },
        { group: "j", date: "2025-06-30", functionalCurrency: 30000, dollarBasis: 34900 },
        { group: "j", date: "2025-09-30", functionalCurrency: 15000, dollarBasis: 17400 },
        { group: "j", date: "2025-12-15", functionalCurrency: 48000, dollarBasis: 55767 },
      ],
    },
  ],
};

/*
 * Separate Schedule I-1, in euros, from the same books (README.md). With no
 * subpart F income, nothing is excluded: line 1 is Schedule C line 10
 * (662,000) and line 5 is lines 11 to 21a (354,000 + 63,000). The bank
 * interest of line 5 is below the de minimis amount of section 954(b)(3), so
 * it is not subpart F income and stays in tested income as passive category
 * income: the separate category code is PAS. No high-tax election.
 */
export const ZEEWIND_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: true,
  grossIncome: 662000,
  allocableDeductions: 417000,
  testedForeignIncomeTaxes: 63000,
  /*
   * Schedule F lines 8a less 8b in dollars (260,000 at the start, 258,360 at
   * the end), a straight line through the four quarter closes, at 0.886. The
   * land is not depreciable property.
   */
  specifiedTangibleProperty: [
    { adjustedBasis: 229997 },
    { adjustedBasis: 229633 },
    { adjustedBasis: 229270 },
    { adjustedBasis: 228907 },
  ],
  // Schedule C line 5; none is qualified interest income.
  interestIncome: 4000,
};

/*
 * Schedule A (Form 8992): her pro rata shares (Regulations section
 * 1.951A-1(d)). She holds 60% of the one class of stock all year, so each
 * share is 60% of the Schedule I-1 dollars, kept to the cent: line 6
 * $276,524, line 8 $258,975 and line 10c $4,515. The dividends paid to Harbor
 * Gauge do not reduce her share: she owned her stock for the whole year
 * (section 951(a)(2)(B)).
 */
export const ZEEWIND_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 165914.4,
  proRataShareOfQbai: 155385,
  proRataShareOfTestedInterestIncome: 2709,
};
