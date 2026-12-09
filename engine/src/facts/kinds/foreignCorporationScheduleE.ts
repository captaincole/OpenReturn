/*
 * Separate Schedule E (Form 5471): the foreign corporation's income, war
 * profits and excess profits taxes, as the filer states them from its books.
 * One part fact per corporation, attached to the corporation's own fact:
 * foreign_corporation.<slug>.schedule_e (makeForeignCorporationPartFactKey).
 * It never restates the corporation: the name, the reference ID, the
 * functional currency and the tax year come from foreign_corporation.<slug>.
 *
 * "Complete a separate Schedule E for each applicable separate category of
 * income" (irs-5471-inst-2025::sec::instructions-for-separate-schedules::b02),
 * so the fact holds one entry per category. The engine adds the totals,
 * translates each tax with its rate tables, and keeps Schedule E-1's balances;
 * every other amount is stated.
 */

import { getForeignCorporationPartFacts } from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

/* The part name of the key: foreign_corporation.<slug>.schedule_e. */
export const SCHEDULE_E_PART = "schedule_e";

/*
 * The ten PTEP groups, in the order of Schedule E-1 columns (e)(i) to (e)(x),
 * with the codes of Section 2 column (d)
 * (irs-5471-inst-2025::sec::ptep-group-classification::b01).
 */
export type PtepGroupCode =
  "R965a" | "R965b" | "959c1" | "R951A" | "R245Ad" | "965a" | "965b" | "951A" | "245Ad" | "951a1A";

export const PTEP_GROUP_CODES: readonly PtepGroupCode[] = [
  "R965a",
  "R965b",
  "959c1",
  "R951A",
  "R245Ad",
  "965a",
  "965b",
  "951A",
  "245Ad",
  "951a1A",
];

/*
 * The income group of a tax paid or accrued directly: Schedule E-1 column (a)
 * subpart F income, (b) tested income, (c) residual income, or a PTEP group
 * of column (e) for a tax on a PTEP distribution received
 * (irs-5471-inst-2025::sec::line-4-3::b01). "Use Schedule Q to determine the
 * taxes attributable to each income group" (::schedule-e-1::b01): the filer
 * states it. A suspended tax is never in Part I
 * (::part-i-taxes-for-which-a-foreign-tax-credit-is::b01).
 */
export type ScheduleETaxGroup = "subpart_f" | "tested" | "residual" | PtepGroupCode;

/*
 * The exceptions that translate a tax at the rate of the day it was paid
 * instead of the average rate (::section-70352-of-public-law-119-21-139-stat-72-july::b02):
 * 1 paid before the year began, 2 accrued and not paid within 2 years, 4 a
 * corporation on the cash basis, 5 an inflationary currency. Exception 3, the
 * section 986(a)(1)(D) election, is Part II's answer.
 */
export type ScheduleERateException =
  "paid_before_year" | "unpaid_within_two_years" | "cash_basis" | "inflationary_currency";

/*
 * Scope of a foreign corporation's section 986(a)(1)(D) election
 * (26 CFR 1.986(a)-1(a)(2)(iv)(B)). Absent: all_nonfunctional.
 */
export type ExchangeRateElectionScope = "all_nonfunctional" | "dollar_qbu_only";

/* Part I, Section 1: one tax paid or accrued directly, to one country (::section-1-taxes-paid-or-accrued-directly-by::b01–b04). */
export interface ScheduleEDirectTax {
  /* Columns (a) and (b): the payor (the corporation, a pass-through entity it owns, a branch or QBU). */
  payorName: string;
  payorId: string;
  /* Column (c): a tax suspended under section 909 in an earlier year and unsuspended this year. Absent: no. */
  unsuspended?: boolean;
  /* Column (d): the two-letter country code. */
  country: string;
  /* Column (e): the last day of the foreign tax year to which the tax relates, YYYY-MM-DD. */
  foreignTaxYearEnd: string;
  /* Column (f): the last day of the U.S. tax year to which it relates. Absent: the corporation's annual accounting period. */
  usTaxYearEnd?: string;
  /* Column (g): the foreign taxable income base, in the local currency. */
  incomeSubjectToTax: number;
  /* Column (h): the tax is on U.S. source income. Absent: no. */
  usSourceIncome?: boolean;
  /* Column (i): ISO 4217 code of the currency in which the tax is payable. */
  localCurrency: string;
  /* Column (j): the tax, in that currency. */
  taxInLocalCurrency: number;
  /* An exception that takes the rate of the payment date. Absent: none. */
  rateException?: ScheduleERateException;
  /* The day the tax was paid, YYYY-MM-DD: needed with an exception or the Part II election unless useProvisionalYearEndRate is true. */
  paidOn?: string;
  /*
   * Accrued but unpaid foreign income tax translated at the provisional
   * year-end spot rate under a section 986(a)(1)(D) election or inflationary
   * currency exception (26 CFR 1.986(a)-1(a)(2)(iii), (a)(2)(iv)(A)). Absent: no.
   */
  useProvisionalYearEndRate?: boolean;
  /*
   * True when the tax is attributable to a QBU of the foreign corporation with
   * a U.S. dollar functional currency; read when exchangeRateElectionScope is
   * "dollar_qbu_only" (26 CFR 1.986(a)-1(a)(2)(iv)(B)). Absent: no.
   */
  attributableToDollarQbu?: boolean;
  /*
   * Column (m), when the local currency is neither the functional currency nor
   * the U.S. dollar: the tax in the functional currency, from the books.
   */
  taxInFunctionalCurrency?: number;
  /* Schedule E-1, line 4 (or line 3a for an unsuspended tax): the column the tax goes to. */
  group: ScheduleETaxGroup;
}

/* Part I, Section 2: taxes deemed paid on one PTEP distribution from a lower-tier corporation (::column-a::b01, ::ptep-group-classification::b01–b03). */
export interface ScheduleEDeemedPaidTax {
  /* Columns (a) to (c): the lower-tier distributing corporation and the country code. */
  corporationName: string;
  corporationId: string;
  country: string;
  /* Column (d) and (e): the PTEP group and the year of the annual PTEP account. */
  ptepGroup: PtepGroupCode;
  ptepYear: number;
  /* Columns (f) and (g): in the distributing corporation's functional currency. */
  ptepDistributed: number;
  ptepInGroup: number;
  /* Column (h): the PTEP group taxes, in U.S. dollars. */
  groupTaxes: number;
}

/* Part III: taxes for which a credit is disallowed, of one payor, in functional currency (::part-iii-taxes-for-which-foreign-tax-credit-is::b01–b03). */
export interface ScheduleEDisallowedTax {
  payorName: string;
  payorId: string;
  section901j?: number; // (c)
  section901kl?: number; // (d)
  section901m?: number; // (e)
  usTaxes?: number; // (f)
  /* (g): taxes of the current year suspended under section 909; Schedule E-1 line 3b column (d) carries them. */
  suspended?: number;
  other?: number; // (h)
}

/* A Schedule E-1 column: (a), (b), (c), (d) suspended taxes, or a PTEP group of column (e). */
export type ScheduleE1Column = ScheduleETaxGroup | "suspended";

/* One stated Schedule E-1 line, in U.S. dollars: an amount per column, with its sign (a reduction below 0). */
export type ScheduleE1Amounts = Partial<Record<ScheduleE1Column, number>>;

/*
 * The Schedule E-1 lines the filer states (::schedule-e-1::b01 to ::line-15-2::b01).
 * The engine figures lines 1c, 3a, 4, 6, 8, 13, 15 and 16, and line 3b
 * column (d). A column the form shades on a line is not read.
 */
export interface ScheduleE1Statement {
  beginningBalance?: ScheduleE1Amounts; // 1a: the prior year's line 16
  beginningAdjustments?: ScheduleE1Amounts; // 1b
  redetermination?: ScheduleE1Amounts; // 2
  suspendedUnderAntiSplitter?: ScheduleE1Amounts; // 3b, columns (a), (b), (c) and (e)
  nonrecognitionCarryover?: ScheduleE1Amounts; // 5
  otherAdjustments?: ScheduleE1Amounts; // 7
  deemedPaidInclusions?: ScheduleE1Amounts; // 9: negative amounts
  deemedPaidDistributions?: ScheduleE1Amounts; // 10: negative amounts
  reclassified?: ScheduleE1Amounts; // 11
  other?: ScheduleE1Amounts; // 12
}

/* One separate category of income: one printed Schedule E. */
export interface ScheduleECategory {
  /* Line a: the code of the Form 1118 instructions ("GEN", "PAS", "901j", "RBT PAS"). */
  code: string;
  /* Line b: with code 901j, the sanctioned country's two-letter code. */
  sanctionedCountry?: string;
  /* Line c: with an RBT code, the treaty country's two-letter code. */
  treatyCountry?: string;
  directTaxes?: ScheduleEDirectTax[];
  deemedPaidTaxes?: ScheduleEDeemedPaidTax[];
  disallowedTaxes?: ScheduleEDisallowedTax[];
  earningsTaxes?: ScheduleE1Statement;
}

export interface ForeignCorporationScheduleEValue {
  /* Part II: an election under section 986(a)(1)(D) is in effect, for tax years beginning after 2004. */
  exchangeRateElection: boolean;
  /* Part II: the date of the election, YYYY-MM-DD, when "Yes". */
  exchangeRateElectionDate?: string;
  /* Scope of the section 986(a)(1)(D) election (26 CFR 1.986(a)-1(a)(2)(iv)(B)). Absent: "all_nonfunctional". */
  exchangeRateElectionScope?: ExchangeRateElectionScope;
  categories: ScheduleECategory[];
}

/* Every corporation's Schedule E fact, keyed by the corporation's slug. */
export function getForeignCorporationScheduleEFacts(
  facts: ReadonlyArray<FactRow>,
): Array<{ key: string; slug: string; value: ForeignCorporationScheduleEValue }> {
  return getForeignCorporationPartFacts(facts, SCHEDULE_E_PART).map((row) => ({
    ...row,
    value: row.value as ForeignCorporationScheduleEValue,
  }));
}
