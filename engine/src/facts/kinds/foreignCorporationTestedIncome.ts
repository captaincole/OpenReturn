/*
 * Schedule I-1 (Form 5471): the controlled foreign corporation's amounts for
 * the section 951A inclusion, "determined at the CFC level"
 * (irs-5471-inst-2025::sec::schedule-i-1::b01). One part fact per
 * corporation, attached to its foreign_corporation.<slug> fact:
 * foreign_corporation.<slug>.schedule_i_1 (makeForeignCorporationPartFactKey).
 * The corporation's identity, its functional currency and its tax year stay
 * on the main fact.
 *
 * Every amount is in the corporation's functional currency, from its books
 * and the filer's adviser ("Enter the amounts on lines 1 through 10c in the
 * CFC's functional currency", ::schedule-i-1::b01). The engine figures the
 * form's own lines (3, 4, 6, 7 to 9d, 10c) and the U.S. dollars; no exchange
 * rate is stated here.
 */

import { getForeignCorporationPartFacts } from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

/* The part key of Schedule I-1: foreign_corporation.<slug>.schedule_i_1. */
export const FOREIGN_CORPORATION_TESTED_INCOME_PART = "schedule_i_1";

/*
 * One quarter close of the corporation's tax year: its aggregate adjusted
 * bases in specified tangible property (the QBAI of line 8). "QBAI is the
 * average of the CFC's aggregate adjusted bases, as of the close of each
 * quarter of its tax year, in specified tangible property used in its trade
 * or business in the production of tested income" (::line-8-2::b01, b02).
 */
export interface SpecifiedTangiblePropertyQuarter {
  /*
   * The adjusted bases at the quarter close, figured with the alternative
   * depreciation system of section 168(g), and for dual-use property only the
   * part the dual use ratio gives (::line-8-2::b02).
   */
  adjustedBasis: number;
  /*
   * A short quarter of a short tax year: its number of days (26 CFR
   * 1.951A-3(f)(2)). Absent for a full quarter. A full tax year has four full
   * quarters.
   */
  shortQuarterDays?: number;
}

export interface ForeignCorporationTestedIncomeValue {
  /*
   * The separate category code at the top: "A Schedule I-1 that includes
   * passive category income on line 6 must include the code for passive
   * category income (PAS) ... the taxpayer should enter the code 'GEN'" for
   * general category income only (::schedule-i-1::b02).
   */
  includesPassiveCategoryIncome: boolean;
  /* Line 1: gross income; negative when cost of goods sold exceeds gross receipts (::line-1-4::b01). */
  grossIncome: number;
  /* Lines 2a to 2e, the exclusions of 26 CFR 1.951A-2(c) (::line-2-3::b01). Absent: none. */
  effectivelyConnectedIncome?: number; // 2a (::line-2a-2::b01)
  subpartFIncome?: number; // 2b (::line-2b-2::b01)
  highTaxExceptionIncome?: number; // 2c (::line-2c::b01)
  relatedPartyDividends?: number; // 2d (::line-2d::b01)
  foreignOilAndGasExtractionIncome?: number; // 2e (::line-2e::b01)
  /* Line 5: the deductions (taxes included) properly allocable to line 4; may be negative (::line-5-4::b01). */
  allocableDeductions: number;
  /*
   * Line 7 before its rule: the foreign income taxes "properly attributable
   * to the CFC's tested income group" (::line-7-2::b01). The engine enters
   * zero for a tested loss. Absent: none.
   */
  testedForeignIncomeTaxes?: number;
  /*
   * True when any tested foreign income tax on line 7 is subject to an IRC
   * section 986(a)(1)(B)-(D) or (a)(2)(A) spot-rate translation rule (paid
   * before the tax year, paid more than 2 years after, inflationary currency,
   * cash-basis CFC, or section 986(a)(1)(D) election on nonfunctional tax)
   * rather than the CFC's average exchange rate (::line-7-2::b01). Absent: no.
   */
  testedTaxesSpotRateException?: boolean;
  /* Line 8 and line 9c: each quarter close of the tax year. Absent or empty: no specified tangible property. */
  specifiedTangibleProperty?: SpecifiedTangiblePropertyQuarter[];
  /*
   * The corporation's share of a partnership's average adjusted basis in its
   * depreciable tangible property (::line-8-2::b03; 26 CFR 1.951A-3(g)),
   * which adds to QBAI. Absent: none.
   */
  partnershipSpecifiedTangibleProperty?: number;
  /* Line 9a: the interest expense included on line 5 (::line-9a::b01). Absent: none. */
  interestExpense?: number;
  /* Line 9b: qualified interest expense, 26 CFR 1.951A-4(b)(1)(iii) (::line-9b::b01). Absent: none. */
  qualifiedInterestExpense?: number;
  /* Line 10a: the interest income included in line 4 (::line-10a::b01). Absent: none. */
  interestIncome?: number;
  /* Line 10b: qualified interest income, 26 CFR 1.951A-4(b)(2)(iii) (::line-10b::b01). Absent: none. */
  qualifiedInterestIncome?: number;
}

export interface ForeignCorporationTestedIncomeFact {
  key: string;
  slug: string;
  value: ForeignCorporationTestedIncomeValue;
}

/* Every Schedule I-1 part fact, one per corporation that has one, in the order recorded. */
export function getForeignCorporationTestedIncomeFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationTestedIncomeFact[] {
  return getForeignCorporationPartFacts(facts, FOREIGN_CORPORATION_TESTED_INCOME_PART).map(
    (fact) => ({ ...fact, value: fact.value as ForeignCorporationTestedIncomeValue }),
  );
}
