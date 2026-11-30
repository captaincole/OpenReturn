/*
 * Separate Schedule Q (Form 5471), CFC income by CFC income groups: the
 * controlled foreign corporation's income, deductions, taxes and assets in
 * each income group, as the filer states them from the corporation's books
 * (irs-5471-inst-2025::sec::schedule-q::b01). One fact per corporation,
 * attached to its foreign_corporation.<slug> fact as
 * foreign_corporation.<slug>.schedule_q (makeForeignCorporationPartFactKey).
 * It never restates the corporation's identity.
 *
 * The fact lists one entry for each Schedule Q the filer completes: "Complete
 * a separate Schedule Q for each applicable separate category of income"
 * (::specific-instructions-for-schedule-q::b01), for each passive grouping
 * (::codes-for-categories-of-income::b01), for U.S. source and foreign source
 * income, and for FOGEI or FORI income (::codes-for-passive-groups::b03,
 * b04). The Schedule Q with code "TOTAL" is the engine's sum of the others,
 * never stated.
 *
 * Every amount is in the corporation's functional currency, except column
 * (xii), the creditable foreign taxes, in U.S. dollars as the form prints it
 * ("Enter amounts in functional currency of the foreign corporation (unless
 * otherwise noted)", irs-5471-schq-face-2025::sec::face-page-1::b01). An
 * expense or a tax is a positive number; a loss of gross income is negative.
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

/* The part of foreign_corporation.<slug>.<part> that holds Schedule Q. */
export const FOREIGN_CORPORATION_SCHEDULE_Q_PART = "schedule_q";

/* Line A: the separate category codes (::codes-for-categories-of-income::b01). "TOTAL" is computed. */
export type ScheduleQCategoryCode = "PAS" | "901j" | "GEN";

/* Line B: the passive groupings of Regulations section 1.904-4(c)(3) (::codes-for-passive-groups::b01). */
export type ScheduleQPassiveGroupingCode = "i" | "ii" | "iii" | "iv";

/* Columns (ii) to (x) and (xiii), for every row: amounts allocated to the item of income. */
export interface ScheduleQAmounts {
  grossIncome?: number; // (ii)
  definitelyRelatedExpenses?: number; // (iii)
  relatedPersonInterestExpense?: number; // (iv)
  otherInterestExpense?: number; // (v)
  researchAndExperimentalExpenses?: number; // (vi)
  /* Column (vii), "Other Expenses (attach statement)": the total; the statement is not written. */
  otherExpenses?: number; // (vii)
  taxOnReattributedIncome?: number; // (viii), ::line-4-6::b04
  taxOnOtherDisregardedPayments?: number; // (ix), ::line-4-6::b05
  otherCurrentYearTaxes?: number; // (x), ::line-4-6::b06
  averageAssetValue?: number; // (xiii), ::line-4-6::b07
}

/* Column (xii): "Foreign taxes for which credit is allowed (U.S. dollars)" (::line-4-6::b06). */
export interface ScheduleQCreditableTaxes {
  creditableForeignTaxesUsd?: number;
}

/* Column (xv): the reduction when subpart F income exceeds current-year E&P (::line-4-6::b09). */
export interface ScheduleQLossAllocation {
  lossAllocation?: number;
}

/* A unit's name and column (i), the two-letter country code (::line-4-6::b03). */
export interface ScheduleQUnitName {
  unitName: string;
  countryCode?: string;
}

/* One tested unit or QBU under lines 1a to 1j (::line-1-5::b04). */
export interface ScheduleQSubpartFUnit
  extends ScheduleQUnitName, ScheduleQAmounts, ScheduleQCreditableTaxes, ScheduleQLossAllocation {
  /* Column (xiv): the subpart F high-tax exception of section 954(b)(4) applies (::line-4-6::b08). */
  highTaxException?: boolean;
}

/* One tested unit under line 3; the form prints no column (xv) there. */
export interface ScheduleQTestedUnit
  extends ScheduleQUnitName, ScheduleQAmounts, ScheduleQCreditableTaxes {
  /* Column (xiv): the GILTI high-tax exclusion of Regulations section 1.951A-2(c)(7) applies (::line-4-6::b08). */
  highTaxExclusion?: boolean;
}

/* One QBU under line 4; the form prints no column (xii), (xiv) or (xv) there. */
export interface ScheduleQResidualUnit extends ScheduleQUnitName, ScheduleQAmounts {}

/* Lines 1k to 1m: one row each, with no units (::line-1-5::b06). */
export interface ScheduleQSingleRow
  extends ScheduleQAmounts, ScheduleQCreditableTaxes, ScheduleQLossAllocation {
  countryCode?: string;
}

/* Line 2, recaptured subpart F income of section 952(c)(2) (::line-2-4::b01): columns (i), (ii) and (xv) only. */
export interface ScheduleQRecapturedIncome extends ScheduleQLossAllocation {
  countryCode?: string;
  grossIncome: number;
}

/* The subpart F income groups with units, lines 1a to 1j, in form order. */
export type ScheduleQSubpartFGroup =
  | "dividendsInterestRentsRoyaltiesAnnuities" // 1a
  | "certainPropertyTransactions" // 1b
  | "commoditiesTransactions" // 1c
  | "foreignCurrencyGain" // 1d
  | "incomeEquivalentToInterest" // 1e
  | "otherForeignPersonalHoldingCompanyIncome" // 1f
  | "foreignBaseCompanySales" // 1g
  | "foreignBaseCompanyServices" // 1h
  | "fullInclusionForeignBaseCompany" // 1i
  | "insurance"; // 1j

/* One Schedule Q as the filer completes it. */
export interface ScheduleQStated {
  categoryCode: ScheduleQCategoryCode; // line A
  /* Line B, required with "PAS". */
  passiveGroupingCode?: ScheduleQPassiveGroupingCode;
  /* Line C, required with "901j": the two-letter code of the sanctioned country. */
  sanctionedCountryCode?: string;
  /* Line D. */
  source: "us" | "foreign";
  /* Line E: this Schedule Q reports foreign oil and gas extraction income or foreign oil related income. Absent: no. */
  oilAndGasIncome?: boolean;
  /* Lines 1a to 1j: each unit with an amount in the group. A group with no unit is absent. */
  subpartFUnits?: Partial<Record<ScheduleQSubpartFGroup, ScheduleQSubpartFUnit[]>>;
  internationalBoycottIncome?: ScheduleQSingleRow; // 1k
  bribesKickbacksAndOtherPayments?: ScheduleQSingleRow; // 1l
  section901jIncome?: ScheduleQSingleRow; // 1m
  recapturedSubpartFIncome?: ScheduleQRecapturedIncome; // 2
  testedUnits?: ScheduleQTestedUnit[]; // 3
  residualUnits?: ScheduleQResidualUnit[]; // 4
}

export interface ForeignCorporationScheduleQFactValue {
  /* Each Schedule Q in the order printed; an empty list is an answer still missing. */
  schedules: ScheduleQStated[];
}

export interface ForeignCorporationScheduleQFact {
  key: string;
  slug: string;
  value: ForeignCorporationScheduleQFactValue;
}

export function makeForeignCorporationScheduleQFactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, FOREIGN_CORPORATION_SCHEDULE_Q_PART);
}

/* Every corporation's Schedule Q fact, in the order recorded. */
export function getForeignCorporationScheduleQFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationScheduleQFact[] {
  return getForeignCorporationPartFacts(facts, FOREIGN_CORPORATION_SCHEDULE_Q_PART).map((fact) => ({
    key: fact.key,
    slug: fact.slug,
    value: fact.value as ForeignCorporationScheduleQFactValue,
  }));
}
