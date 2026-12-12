/*
 * The schedules printed inside Form 5471 (Schedules A, B, C, F, G and I), as
 * the filer states them for one foreign corporation (foreignCorporation.ts
 * holds the fact). Every amount is a stated answer from the corporation's
 * books: the engine adds the form's totals and translates nothing.
 */

/* Schedule A: one class of stock (irs-5471-face-2025, page 1). */
export interface ForeignCorporationStockClass {
  /* Column (a): the description of the class. */
  description: string;
  /* Column (b)(i) and (ii): shares issued and outstanding at the beginning and the end of the annual accounting period. */
  sharesBeginning: number;
  sharesEnd: number;
}

/* One class of stock that one shareholder holds (Schedule B, columns (b) to (d)). */
export interface ForeignCorporationShareholding {
  /* Column (b): it "should match the corresponding description entered in Schedule A, column (a)". */
  description: string;
  sharesBeginning: number;
  sharesEnd: number;
}

/* One Schedule B row. */
export interface ForeignCorporationShareholder {
  /* Column (a): name, address and identifying number, as one entry (Part II adds the country, when it applies). */
  nameAddressAndId: string;
  holdings: ForeignCorporationShareholding[];
  /*
   * Part I column (e): "each shareholder's allocable percentage of the foreign
   * corporation's subpart F income" (irs-5471-inst-2025::sec::part-i::b01), as
   * a percentage: 100 for all of it. Part II has no column (e).
   */
  subpartFPercentage?: number;
}

/*
 * One Schedule C line: the amount in the functional currency and in U.S.
 * dollars "translated from functional currency (using GAAP translation rules)"
 * (the form's Important note). The filer states both; with the U.S. dollar as
 * functional currency only usDollars is read. A line with no amount is absent.
 */
export interface ForeignCorporationAmount {
  functionalCurrency?: number;
  usDollars?: number;
}

/*
 * Schedule C, the income statement, one entry for each line the filer
 * completes (irs-5471-inst-2025::sec::schedule-c::b01). Lines 1c, 3, 10, 18,
 * 19, 22 and 24 are the form's arithmetic. Each amount is entered as the
 * books show it: an expense or a loss as a positive number on a deduction line
 * (11 to 17), a loss as a negative number on an income line (7, 8a, 8b, 9).
 * Line 20 is entered with its sign (a gain above 0, a loss below 0); lines 21a,
 * 21b and 23c are an expense above 0 and a benefit below 0 (::line-21::b01).
 */
export interface ForeignCorporationIncomeStatement {
  grossReceipts?: ForeignCorporationAmount; // 1a
  returnsAndAllowances?: ForeignCorporationAmount; // 1b
  costOfGoodsSold?: ForeignCorporationAmount; // 2
  dividends?: ForeignCorporationAmount; // 4
  interest?: ForeignCorporationAmount; // 5
  grossRents?: ForeignCorporationAmount; // 6a
  grossRoyalties?: ForeignCorporationAmount; // 6b
  capitalAssetGainOrLoss?: ForeignCorporationAmount; // 7
  currencyGainUnrealized?: ForeignCorporationAmount; // 8a
  currencyGainRealized?: ForeignCorporationAmount; // 8b
  otherIncome?: ForeignCorporationAmount; // 9
  compensation?: ForeignCorporationAmount; // 11
  rentsPaid?: ForeignCorporationAmount; // 12a
  royaltiesPaid?: ForeignCorporationAmount; // 12b
  interestPaid?: ForeignCorporationAmount; // 13
  depreciation?: ForeignCorporationAmount; // 14
  depletion?: ForeignCorporationAmount; // 15
  taxes?: ForeignCorporationAmount; // 16
  otherDeductions?: ForeignCorporationAmount; // 17
  unusualItems?: ForeignCorporationAmount; // 20
  incomeTaxCurrent?: ForeignCorporationAmount; // 21a
  incomeTaxDeferred?: ForeignCorporationAmount; // 21b
  translationAdjustments?: ForeignCorporationAmount; // 23a
  otherComprehensiveIncome?: ForeignCorporationAmount; // 23b
  incomeTaxOnOtherComprehensiveIncome?: ForeignCorporationAmount; // 23c
}

/* One Schedule F line, in U.S. dollars: column (a) the beginning, column (b) the end of the annual accounting period. */
export interface ForeignCorporationBalance {
  beginning?: number;
  end?: number;
}

/*
 * Schedule F, the balance sheet, "in U.S. dollars" (irs-5471-inst-2025::sec::schedule-f::b01).
 * Lines 14 and 24 are the form's totals. The four lines printed in
 * parentheses (2b, 9b, 10b, 12d) and line 23 are entered as positive amounts:
 * the form subtracts them.
 */
export interface ForeignCorporationBalanceSheet {
  cash?: ForeignCorporationBalance; // 1
  tradeReceivables?: ForeignCorporationBalance; // 2a
  badDebtAllowance?: ForeignCorporationBalance; // 2b
  derivativeAssets?: ForeignCorporationBalance; // 3
  inventories?: ForeignCorporationBalance; // 4
  otherCurrentAssets?: ForeignCorporationBalance; // 5
  loansToShareholders?: ForeignCorporationBalance; // 6
  investmentInSubsidiaries?: ForeignCorporationBalance; // 7
  otherInvestments?: ForeignCorporationBalance; // 8
  depreciableAssets?: ForeignCorporationBalance; // 9a
  accumulatedDepreciation?: ForeignCorporationBalance; // 9b
  depletableAssets?: ForeignCorporationBalance; // 10a
  accumulatedDepletion?: ForeignCorporationBalance; // 10b
  land?: ForeignCorporationBalance; // 11
  goodwill?: ForeignCorporationBalance; // 12a
  organizationCosts?: ForeignCorporationBalance; // 12b
  otherIntangibles?: ForeignCorporationBalance; // 12c
  accumulatedAmortization?: ForeignCorporationBalance; // 12d
  otherAssets?: ForeignCorporationBalance; // 13
  accountsPayable?: ForeignCorporationBalance; // 15
  otherCurrentLiabilities?: ForeignCorporationBalance; // 16
  derivativeLiabilities?: ForeignCorporationBalance; // 17
  loansFromShareholders?: ForeignCorporationBalance; // 18
  otherLiabilities?: ForeignCorporationBalance; // 19
  preferredStock?: ForeignCorporationBalance; // 20a
  commonStock?: ForeignCorporationBalance; // 20b
  paidInCapital?: ForeignCorporationBalance; // 21
  retainedEarnings?: ForeignCorporationBalance; // 22
  treasuryStock?: ForeignCorporationBalance; // 23
}

/* Schedule G line 20b: the Top-up Tax paid or accrued, by type, in U.S. dollars. */
export interface ForeignCorporationTopUpTax {
  incomeInclusionRule?: number;
  qualifiedDomesticMinimum?: number;
  undertaxedProfitsRule?: number;
}

/*
 * Schedule G, Other Information: the Yes/No answers and the amounts that go
 * with a "Yes". An amount is read only when its question is answered "Yes".
 * Question 6 (FDII) and questions 19a and 19b are not asked: an individual
 * cannot claim the section 250 deduction, and lines 19a and 19b are completed
 * "only if the filer is a domestic corporation" (irs-5471-inst-2025::sec::question-18a::b01).
 */
export interface ForeignCorporationOtherInformation {
  ownsForeignPartnershipInterest: boolean; // 1
  ownsTrustInterest: boolean; // 2
  ownsDisregardedEntitiesOrBranches: boolean; // 3a
  hasQbuWithOtherCurrency: boolean; // 3b
  forms8964TraAttached?: number; // 3b
  baseErosionPaymentOrBenefit: boolean; // 4a
  baseErosionPayments?: number; // 4b
  baseErosionTaxBenefits?: number; // 4c
  section267ADisallowed: boolean; // 5a
  section267ADisallowedAmount?: number; // 5b
  costSharingArrangement: boolean; // 7
  triangularReorganizationStock: boolean; // 8
  section367dIntangibles: boolean; // 9a
  /* 9b: in functional currency. */
  section367dEarningsReduction?: number;
  expatriatedForeignSubsidiary: boolean; // 10
  reportableTransaction: boolean; // 11
  section901mDisqualifiedTax: boolean; // 12
  section909Taxes: boolean; // 13
  line14Yes: boolean; // 14
  /* 14: the codes of the Schedule G, line 14 table, in capital letters. */
  line14Codes?: string[];
  section163jDisallowed: boolean; // 15
  section163jDisallowedAmount?: number;
  section163jCarryforward: boolean; // 16
  section163jCarryforwardAmount?: number;
  extraordinaryReduction: boolean; // 17a
  /* 17b: asked only after a "Yes" to 17a. */
  closeTaxYearElection?: boolean;
  safeHavenLoanWithinRange: boolean; // 18a
  safeHavenLoanOutsideRange: boolean; // 18b
  topUpTaxPaid: boolean; // 20a
  topUpTax?: ForeignCorporationTopUpTax; // 20b
  section304Transaction: boolean; // 21a
  /* 21b(1) and (2): in functional currency, an increase above 0 and a decrease below 0. */
  section304PtepChange?: number;
  section304OtherEarningsChange?: number;
}

/* An extraordinary disposition account balance at the beginning and the end of the year. */
export interface ForeignCorporationAccountBalance {
  beginning: number;
  end: number;
}

/*
 * Schedule I: the filer's share of the corporation's income, in U.S. dollars
 * (irs-5471-inst-2025::sec::schedule-i::b01). Lines 1e to 1h are the results
 * of Worksheet A and line 2 of Worksheet B, as the filer states them. Line 1a
 * is left out: "Noncorporate U.S. shareholders should leave line 1a blank"
 * (::line-1a::b01). Line 9 is left out: it is for a filer that "is a domestic
 * corporation" (::line-9::b01). An amount that does not apply is absent.
 */
export interface ForeignCorporationShareholderIncome {
  hybridDividendSubpartF?: number; // 1b
  tieredExtraordinaryDisposition?: number; // 1c
  tieredExtraordinaryReduction?: number; // 1d
  foreignPersonalHoldingCompanyIncome?: number; // 1e (Worksheet A line 53)
  foreignBaseCompanySalesIncome?: number; // 1f (Worksheet A line 57)
  foreignBaseCompanyServicesIncome?: number; // 1g (Worksheet A line 61)
  otherSubpartFIncome?: number; // 1h (Worksheet A line 67), without the boycott income: Schedule C (Form 5713) adds it (decision 5471-3)
  section956Amount?: number; // 2 (Worksheet B line 19)
  factoringIncome?: number; // 4
  section245AEligibleDividends?: number; // 5a
  extraordinaryDispositionDividends?: number; // 5b
  extraordinaryReductionDividends?: number; // 5c
  section245AeDividends?: number; // 5d
  otherDividends?: number; // 5e
  /*
   * 6: the section 986(c) gain (above 0) or loss (below 0) on a distribution of
   * previously taxed E&P. Read only when separate Schedule P does not file for
   * the corporation (its decision says no): Schedule P computes the gain from
   * its own distributions (federal/5471/scheduleILine6.ts).
   */
  ptepExchangeGainOrLoss?: number;
  incomeBlocked: boolean; // 7a
  incomeUnblocked: boolean; // 7b
  hasExtraordinaryDispositionAccount: boolean; // 8a
  shareholderEdAccount?: ForeignCorporationAccountBalance; // 8b
  aggregateEdAccount?: ForeignCorporationAccountBalance; // 8c
}
