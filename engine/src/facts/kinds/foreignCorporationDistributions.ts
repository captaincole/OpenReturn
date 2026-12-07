/*
 * Separate Schedule R (Form 5471): the distributions a foreign corporation
 * made during its annual accounting period, from its books
 * (irs-5471-inst-2025::sec::schedule-r::b01). One fact per corporation,
 * attached to the corporation's own fact (foreignCorporation.ts):
 * foreign_corporation.<slug>.schedule_r. It never restates the corporation.
 *
 * Every distribution the corporation made, to every shareholder, not only the
 * filer's share (decision 5471-schedule-r-1). Each one is split into parts by
 * code section, as the instructions ask: "Report parts of a distribution on
 * separate rows if the distribution is partially taxable and partially
 * nontaxable, or if the distribution is either taxable or nontaxable by reason
 * of different Code sections" (irs-5471-inst-2025::sec::name-of-person-filing-form-5471::b01).
 * Every amount is in the corporation's functional currency (the form's
 * columns (c) and (d)): no exchange rate.
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * The code sections of the instructions' example (::b02): a nontaxable
 * distribution of PTEP under section 959(a), a dividend eligible for the
 * section 245A deduction, a dividend under section 301(c)(1), a return of
 * basis under section 301(c)(2), and gain under section 301(c)(3).
 */
export type ForeignCorporationDistributionTreatment =
  | "ptep_section_959a"
  | "dividend_section_245a"
  | "dividend_section_301c1"
  | "basis_section_301c2"
  | "gain_section_301c3";

export const FOREIGN_CORPORATION_DISTRIBUTION_TREATMENTS: readonly ForeignCorporationDistributionTreatment[] =
  [
    "ptep_section_959a",
    "dividend_section_245a",
    "dividend_section_301c1",
    "basis_section_301c2",
    "gain_section_301c3",
  ];

/* One part of a distribution: one row of the schedule. */
export type ForeignCorporationDistributionPart =
  | {
      treatment: ForeignCorporationDistributionTreatment;
      /* In functional currency. */
      amount: number;
    }
  | {
      /* Another code section (section 959(b), section 1248, ...): the books' own words. */
      treatment: "other";
      amount: number;
      /* Column (a): cash or noncash, taxable or nontaxable, and the code section. */
      description: string;
      /* Whether the part is out of earnings and profits (column (d)). */
      fromEarningsAndProfits: boolean;
      /* Whether the part is a distribution of previously taxed E&P (e.g., section 959(b)), included in Schedule P line 8 reconciliation. */
      isPtep?: boolean;
    };

/* Property the corporation distributed: the statement a noncash distribution needs (::b02). */
export interface ForeignCorporationDistributedProperty {
  description: string;
  fairMarketValue: number;
  taxBasis: number;
}

export interface ForeignCorporationDistribution {
  /* YYYY-MM-DD. */
  date: string;
  /* The money paid. */
  money: number;
  /* Property distributed; absent or empty: a cash distribution. */
  property?: ForeignCorporationDistributedProperty[];
  /*
   * Liabilities of the corporation the shareholders assumed, and liabilities
   * the property is subject to before and after the distribution (::b02, ::b03).
   * Absent: none.
   */
  liabilities?: number;
  /* The parts by code section, in the order the rows print. They add up to the distribution's amount. */
  parts: ForeignCorporationDistributionPart[];
}

export interface ForeignCorporationDistributionsFactValue {
  /* In date order: the order of the rows. Empty: no distribution during the period. */
  distributions: ForeignCorporationDistribution[];
}

export interface ForeignCorporationDistributionsFact {
  key: string;
  slug: string;
  value: ForeignCorporationDistributionsFactValue;
}

/* The part key of Schedule R: foreign_corporation.<slug>.schedule_r. */
export const FOREIGN_CORPORATION_DISTRIBUTIONS_PART = "schedule_r";

export function makeForeignCorporationDistributionsFactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, FOREIGN_CORPORATION_DISTRIBUTIONS_PART);
}

/* Every corporation's Schedule R fact, one per corporation that has one. */
export function getForeignCorporationDistributionsFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationDistributionsFact[] {
  return getForeignCorporationPartFacts(facts, FOREIGN_CORPORATION_DISTRIBUTIONS_PART).map(
    (fact) => ({ ...fact, value: fact.value as ForeignCorporationDistributionsFactValue }),
  );
}
