/*
 * Schedule G-1 (Form 5471): the cost sharing arrangements (CSAs) of one
 * foreign corporation. "A separate Schedule G-1 must be filed for each cost
 * sharing arrangement (CSA) as defined in Regulations section 1.482-7(b) in
 * which the foreign corporation was a controlled participant ... during the
 * tax year. All amounts should be reported in U.S. dollars"
 * (irs-5471-inst-2025::sec::schedule-g-1::b01, b02). One part fact per
 * corporation, attached to its Form 5471 fact:
 * foreign_corporation.<slug>.schedule_g_1, with one entry per arrangement.
 * Every answer is the filer's, from the arrangement's records; the engine
 * figures lines 4, 5b, 7a and 7b from them (federal/5471-schedule-g-1/lines.ts).
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

/* The part name of the key: foreign_corporation.<slug>.schedule_g_1. */
export const COST_SHARING_PART = "schedule_g_1";

/* Line 5c: the methods of Regulations section 1.482-7(g), in the form's order. */
export type PlatformContributionPricingMethod =
  | "comparable_uncontrolled_transaction"
  | "income"
  | "acquisition_price"
  | "market_capitalization"
  | "residual_profit_split"
  | "unspecified";

export const PLATFORM_CONTRIBUTION_PRICING_METHODS: readonly PlatformContributionPricingMethod[] = [
  "comparable_uncontrolled_transaction",
  "income",
  "acquisition_price",
  "market_capitalization",
  "residual_profit_split",
  "unspecified",
];

/*
 * One stretch of the tax year in which the foreign corporation applied one
 * reasonably anticipated benefits (RAB) share to the intangible development
 * costs (IDCs) of the arrangement. One entry when one share applied all year;
 * more, in date order, when the share was updated during the year
 * (irs-5471-inst-2025::sec::schedule-g-1::b02, Regulations section 1.482-7(e)).
 */
export interface CostSharingPeriod {
  /* The RAB share as a percentage: 40 for 40%. */
  rabSharePercentage: number;
  /* The arrangement's total IDCs incurred in this stretch, in U.S. dollars (all participants). */
  intangibleDevelopmentCosts: number;
  /*
   * Optional total present value (USD) of platform contributions made by the
   * U.S. taxpayer during this RAB-share period, valued at this period's RAB
   * share as of the PCT date (26 CFR 1.482-7(e)(1)(i), (g)(1)).
   */
  platformContributionsPresentValue?: number;
}

export interface CostSharingArrangement {
  /* Line 1: a brief description of the arrangement. */
  description: string;
  /* Line 2: the foreign corporation became a participant during the tax year. */
  becameParticipant: boolean;
  /* Line 3: the arrangement was in effect before January 5, 2009. */
  inEffectBefore2009: boolean;
  /* Lines 4, 7a and 7b: the RAB shares and IDCs of the tax year, in date order. */
  periods: CostSharingPeriod[];
  /* Line 5a: a U.S. taxpayer made platform contributions to the arrangement during the tax year. */
  platformContributions: boolean;
  /*
   * Line 5b, asked after a "Yes": the total present value, in U.S. dollars, of
   * all platform contributions the U.S. taxpayer made during the tax year with
   * respect to the foreign corporation, whatever part was paid or included in
   * income this year (irs-5471-inst-2025::sec::schedule-g-1::b03). The engine
   * takes the foreign corporation's RAB share of it.
   */
  platformContributionsPresentValue?: number;
  /*
   * Optional PCT-date RAB share percentage when all platform contributions
   * occurred under one share and the arrangement's RAB share changed during
   * the tax year (26 CFR 1.482-7(e)(1)(i)).
   */
  platformContributionsRabSharePercentage?: number;
  /*
   * Line 5b: true when a present value estimate cannot be given for one or
   * more of the platform contribution transactions, so a statement of the
   * reasons is attached (::schedule-g-1::b03). The engine writes no statement.
   */
  presentValueStatementAttached?: boolean;
  /* Line 5c, asked after a "Yes": each method selected as the best method for one or more of the transactions (::schedule-g-1::b04). */
  pricingMethods?: PlatformContributionPricingMethod[];
  /*
   * Line 6a: the stock-based compensation deductions the filer claimed for
   * the tax year. Absent: none. An individual grants no stock, so this is
   * usually absent (QUESTIONS.md).
   */
  filerStockCompensationDeductions?: number;
  /* Line 6b: the deductions for stock-based compensation granted during the arrangement's term and identified with, or allocable to, its intangible development activity. */
  identifiedStockCompensation: number;
  /*
   * Line 6b: the election of Regulations section 1.482-7(d)(3)(iii)(B) or
   * Notice 2005-99 was made, so a statement goes with Form 5471 and line 6b
   * holds every stock-based compensation IDC (::schedule-g-1::b05). Absent: no.
   */
  stockCompensationElection?: boolean;
  /* Line 6c: stock-based compensation granted during the term was not treated as identified with, or allocable to, the activity. */
  unidentifiedStockCompensation: boolean;
}

export interface CostSharingFactValue {
  /* One entry for each arrangement: one Schedule G-1 each, in this order. */
  arrangements: CostSharingArrangement[];
}

export interface CostSharingFact {
  key: string;
  slug: string;
  value: CostSharingFactValue;
}

export function makeCostSharingFactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, COST_SHARING_PART);
}

/* Every corporation's arrangements, in the order recorded. */
export function getCostSharingFacts(facts: ReadonlyArray<FactRow>): CostSharingFact[] {
  return getForeignCorporationPartFacts(facts, COST_SHARING_PART).map((fact) => ({
    ...fact,
    value: fact.value as CostSharingFactValue,
  }));
}
