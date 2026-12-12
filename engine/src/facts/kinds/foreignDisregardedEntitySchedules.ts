/*
 * Form 8858's schedules for one foreign disregarded entity or foreign branch:
 * the answers a filer states from the entity's books (foreignDisregardedEntity.ts
 * holds the identity and the owners). No information return reports any of
 * them. Amounts are in the column's currency, as the books print them.
 */

import type { ScheduleERateException, ScheduleETaxGroup } from "./foreignCorporationScheduleE.js";

/*
 * One column of Schedule C, the income statement in U.S. GAAP
 * (irs-8858-inst-2025::sec::schedule-c-income-statement::b01). Each field is
 * one line; lines 3, 10 and 14 are figured. Absent: the line is blank.
 */
export interface IncomeStatementAmounts {
  /* Line 1: gross receipts or sales, net of returns and allowances. */
  grossReceipts?: number;
  /* Line 2. */
  costOfGoodsSold?: number;
  /* Line 4. */
  dividends?: number;
  /* Line 5. */
  interest?: number;
  /* Line 6: gross rents, royalties and license fees. */
  rentsRoyaltiesLicenseFees?: number;
  /* Line 7: gross income from performance of services. */
  services?: number;
  /* Line 8: foreign currency gain, or a loss below 0. */
  currencyGainLoss?: number;
  /* Line 9. */
  otherIncome?: number;
  /* Line 11: total deductions, income tax expense left out. */
  deductions?: number;
  /* Line 12: income, war profits and excess profits tax deducted under U.S. GAAP (line-12::b01). */
  incomeTaxExpense?: number;
  /* Line 13: extraordinary items and prior period adjustments, below 0 for a decrease (line-13::b01). */
  otherAdjustments?: number;
}

/*
 * Schedule C. `functionalCurrency` is the functional currency column; for an
 * entity whose functional currency is the U.S. dollar it holds the dollars
 * (only that column prints). An entity on DASTM states the local
 * hyperinflationary currency here ("the functional currency column should
 * reflect local hyperinflationary currency amounts", ::b01).
 */
export interface ForeignEntityIncomeStatement {
  functionalCurrency: IncomeStatementAmounts;
  /*
   * How the dollar column is translated: "average_rate" checks the box above
   * line 1, and the engine translates each line at Schedule H line 8's rate
   * ("The rate used should be the rate stated on Schedule H, line 8", ::b01);
   * "gaap" is the U.S. GAAP translation rules, and the dollars are stated.
   */
  translation: "average_rate" | "gaap";
  /* The dollar column, required with "gaap" and on DASTM; ignored with "average_rate". */
  usDollars?: IncomeStatementAmounts;
}

/*
 * Schedule C-1, section 987 gain or loss: what the owner figured under the
 * section 987 regulations. The engine does not figure section 987 gain or loss.
 */
export interface ForeignEntitySection987 {
  /* Line 1 column (a): remittances in the entity's functional currency. */
  remittances?: number;
  /* Line 1 column (b): the same remittances in the recipient's functional currency. */
  remittancesInRecipientCurrency?: number;
  /* Line 2 column (b): section 987 gain, or a loss below 0, recognized by the recipient (line-2b::b01). */
  gainLossRecognized?: number;
  /* Line 3 column (b): section 987 gain or loss deferred under Regulations section 1.987-12 (line-3b-2::b01). */
  gainLossDeferred?: number;
  /* Line 4: every remittance was treated as made to the direct owner. Asked when line 1 has an amount. */
  allRemittancesToDirectOwner?: boolean;
  /* Line 5: the tax owner changed its method of accounting for section 987 gain or loss this year. */
  changedMethod: boolean;
}

/* One column of Schedule F, in U.S. dollars under U.S. GAAP (schedule-f-balance-sheet::b01). */
export interface BalanceSheetColumn {
  /* Line 1. */
  currentAssets: number;
  /* Line 2. */
  otherAssets: number;
  /* Line 4. Owner's equity (line 5) is total assets less liabilities. */
  liabilities: number;
}

export interface ForeignEntityBalanceSheet {
  beginning: BalanceSheetColumn;
  end: BalanceSheetColumn;
}

/* Schedule G lines 7 and 8: base erosion payments, received (7) or paid (8). */
export interface BaseErosionAnswers {
  /* Line 7a or 8a. */
  any: boolean;
  /* Line 7b or 8b, on Yes. */
  payments?: number;
  /* Line 7c or 8c, on Yes. */
  taxBenefit?: number;
}

/* Schedule G line 14: Top-up Tax under the GloBE Model Rules (line-14a::b01). */
export interface TopUpTaxAnswers {
  /* Line 14a. */
  paid: boolean;
  /* Line 14b(1), (2) and (3), on Yes. */
  incomeInclusionRule?: number;
  qualifiedDomesticMinimum?: number;
  utpr?: number;
}

/* Schedule G, other information. Lines 10 to 13 are for a U.S. corporation and have no answer here. */
export interface ForeignEntityOtherInformation {
  /* Line 1. */
  ownsTrustInterest: boolean;
  /* Line 2: a 10% or more interest in a foreign partnership. */
  ownsForeignPartnershipInterest: boolean;
  /* Line 3: asked only of an FDE whose election was made during the tax year. */
  lossClaimedOnElection?: boolean;
  /* Line 4: a foreign tax disqualified under section 901(m). */
  section901mTax: boolean;
  /* Line 5: foreign taxes under section 909. */
  section909Tax: boolean;
  /* Line 6: a qualified business unit under section 989(a). */
  qualifiedBusinessUnit: boolean;
  /* Lines 7 and 8: asked only when the form is filed through a CFC or a CFP (lines-7-and-8::b01). */
  baseErosionReceived?: BaseErosionAnswers;
  baseErosionPaid?: BaseErosionAnswers;
  /* Line 9: asked only when the tax owner is a CFC (line-9::b01). */
  intracompanyTransactions?: boolean;
  /* Line 14. */
  topUpTax: TopUpTaxAnswers;
}

/* One item of the separate schedule behind Schedule H lines 2 and 3 (lines-2-and-3::b01). */
export interface EarningsAdjustment {
  description: string;
  /* In the functional currency (in U.S. dollars on DASTM), above 0. */
  amount: number;
  kind: "net_addition" | "net_subtraction";
}

/* Schedule H, current earnings and profits or taxable income, in the functional currency. */
export interface ForeignEntityEarnings {
  /*
   * The books are kept in the functional currency under U.S. GAAP: line 1 is
   * then Schedule C line 14 (lines-2-and-3::b01). On DASTM line 1 is always
   * Schedule C line 14 in dollars (schedule-h-current-earnings-and::b01).
   */
  booksInUsGaap: boolean;
  /* Line 1 when the books are not kept under U.S. GAAP: the net income (loss) per the foreign books. */
  netIncomePerForeignBooks?: number;
  /*
   * Line 1 for an FDE or FB of a controlled foreign corporation that uses
   * DASTM with the corporation's functional currency in place of the dollar
   * (26 CFR 1.985-1(b)(2)(ii)(B)(1)): the U.S. GAAP income or loss in that
   * currency. Lines 2, 3 and 5 are then in that currency too.
   */
  dastmIncomeInFunctionalCurrency?: number;
  /* The items of lines 2 and 3. Absent: none. */
  adjustments?: EarningsAdjustment[];
  /* Line 5, on DASTM only: the DASTM gain, or a loss below 0, under Regulations section 1.985-3(d). */
  dastmGainLoss?: number;
}

/* The foreign tax credit separate categories of Schedule J columns (f) to (i). */
export type ForeignEntityTaxCategory = "foreign_branch" | "passive" | "general" | "other";

/*
 * One row of Schedule J: an income tax the entity paid or accrued for a
 * foreign tax year that ends with or within its U.S. tax year, for one
 * separate category (irs-8858-inst-2025::sec::schedule-j-income-taxes-paid-or::b01,
 * foreign-income-taxes-foreign-tax-credit-separate-categories::b01).
 */
export interface ForeignEntityIncomeTax {
  /* Column (a): the two-letter country code. */
  country: string;
  /* Column (b): the last day of the foreign tax year, YYYY-MM-DD. */
  foreignTaxYearEnd: string;
  /* The ISO 4217 code of the currency the tax is payable in. */
  currency: string;
  /* Column (c), in that currency. */
  amount: number;
  category: ForeignEntityTaxCategory;
  /*
   * The day the entity paid the tax, YYYY-MM-DD, only when one of the five
   * exceptions of column (d) applies (paid before the year, not paid within 2
   * years, a section 986(a)(1)(D) election, the cash basis, an inflationary
   * currency): the rate is then that day's. Absent: the average rate (or the
   * provisional year-end spot rate when `useProvisionalYearEndRate` is true).
   */
  paidOnForSpotRate?: string;
  /*
   * True when an accrued-but-unpaid foreign income tax must be translated at
   * the provisional spot rate on the last day of the entity's tax year under
   * 26 CFR 1.986(a)-1(a)(2)(iii) (inflationary currency) or (a)(2)(iv)(A)
   * (section 986(a)(1)(D) election). Ignored when `paidOnForSpotRate` is set.
   */
  useProvisionalYearEndRate?: boolean;
  /*
   * When the tax owner is a controlled foreign corporation: the columns of
   * its Schedule E (Form 5471) that Schedule J does not hold. The tax is the
   * corporation's (26 CFR 1.901-2(f)(4)(ii)) and goes on its Schedule E under
   * the entity's name (irs-5471-inst-2025::sec::question-3a::b01,
   * ::section-1-taxes-paid-or-accrued-directly-by::b01).
   */
  form5471ScheduleE?: EntityTaxOnScheduleE;
}

/* A Schedule J tax's own columns on the corporation's Schedule E, Part I, Section 1. */
export interface EntityTaxOnScheduleE {
  /* Column (g): the foreign taxable income base, in the tax's currency. */
  incomeSubjectToTax: number;
  /* Schedule E-1: the income group the tax is attributable to (Schedule Q). */
  group: ScheduleETaxGroup;
  /* Column (h): the tax is on U.S. source income. Absent: no. */
  usSourceIncome?: boolean;
  /* The exception that sends the tax to the rate of `paidOnForSpotRate` (or the provisional year-end rate). Absent: none, or the corporation's section 986(a)(1)(D) election. */
  rateException?: ScheduleERateException;
  /* Column (m), when the tax's currency is neither the corporation's functional currency nor the dollar: the tax in the functional currency, from the books. */
  taxInFunctionalCurrency?: number;
  /* Line a, the corporation's separate category code ("GEN", "PAS", "901j"), when the Schedule J category is not passive or general. */
  code?: string;
}
