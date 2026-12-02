/*
 * Form 4684 Section C answers: one fact per Ponzi-type investment scheme whose
 * theft loss the taxpayer deducts with the safe harbor of Revenue Procedure
 * 2009-20, as modified by Revenue Procedure 2011-58. The fact exists only when
 * the taxpayer qualifies and chooses the procedure
 * (irs-4684-inst-2025::sec::section-c-theft-loss-deduction-for-ponzi-type::b01);
 * this return is the discovery year (line-42::b01). The taxpayer states each
 * amount.
 */

import type { FraudulentArrangement } from "./casualty.js";

type FactRow = { key: string; value: unknown; category: string };

export interface PonziTheftFactValue {
  /* Part II: the individual or entity that conducted the specified fraudulent arrangement. */
  arrangement: FraudulentArrangement;
  /* Line 40: the initial cash or basis of property invested (line-40::b01). */
  initialInvestment: number;
  /* Line 41: later investments, reinvested amounts included (line-41::b01). */
  subsequentInvestments: number;
  /* Line 42: net income from the arrangement included in income for the years before the discovery year (line-42::b01). */
  incomeReportedPriorYears: number;
  /* Line 44: cash or property withdrawn in all years, income or principal (line-44::b01). */
  withdrawals: number;
  /*
   * Line 46: the taxpayer has a potential third-party recovery (line-46::b01),
   * that is, pursues or intends to pursue one; Part II's declaration for 0.95 is
   * "I have not pursued and do not intend to pursue any potential third-party recovery".
   */
  pursuesThirdPartyRecovery: boolean;
  /* Line 48: amounts actually received as a reimbursement or recovery (line-48::b01). */
  actualRecovery: number;
  /* Line 49: potential insurance/SIPC recovery (line-49::b01). */
  potentialInsuranceRecovery: number;
  /* Part II of Section B: line 34 when the investment was held more than 1 year, else line 29 (line-28::b01). */
  heldMoreThanOneYear: boolean;
  /*
   * Part II, the last statement: the tax years and filing dates of returns that
   * do not satisfy section 6.02 of Revenue Procedure 2009-20. Absent: none.
   */
  priorReturnsNotMeetingConditions?: string;
}

export interface PonziTheftFact {
  schemeSlug: string;
  value: PonziTheftFactValue;
  factKey: string;
}

const PONZI_CATEGORY = "other";
const PONZI_PREFIX = "ponzi_theft.";

export function makePonziTheftFactKey(schemeSlug: string): string {
  return `${PONZI_PREFIX}${schemeSlug}`;
}

export function isPonziTheftFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PONZI_PREFIX && parts[1] !== "";
}

/* Every Ponzi scheme fact, in the order recorded: the order of the Sections C. */
export function getPonziTheftFacts(facts: ReadonlyArray<FactRow>): PonziTheftFact[] {
  return facts
    .filter((row) => row.category === PONZI_CATEGORY && isPonziTheftFactKey(row.key))
    .map((row) => ({
      schemeSlug: row.key.slice(PONZI_PREFIX.length),
      value: row.value as PonziTheftFactValue,
      factKey: row.key,
    }));
}
