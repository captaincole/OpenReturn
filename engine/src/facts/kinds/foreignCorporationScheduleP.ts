/*
 * Separate Schedule P (Form 5471): the U.S. shareholder's own accounts of the
 * corporation's previously taxed earnings and profits (PTEP), in the
 * functional currency (Part I) and as the shareholder's U.S. dollar basis
 * (Part II) (irs-5471-inst-2025::sec::schedule-p::b01). One part fact per
 * corporation, foreign_corporation.<slug>.schedule_p, next to the main fact
 * (foreignCorporation.ts), never restating its identity. "Complete a separate
 * Schedule P for each applicable separate category of income" (::schedule-p::b04),
 * so the fact holds one entry per category. Every amount is the filer's
 * stated answer from the shareholder's PTEP accounts.
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

export const SCHEDULE_P_PART = "schedule_p";

/*
 * The PTEP groups, the columns (a) to (j): "Columns (a) through (j) of
 * Schedule P correspond to columns (e)(i) through (e)(x) of Schedule J"
 * (::part-ii-3::b01). (a) reclassified section 965(a), (b) reclassified
 * section 965(b), (c) general section 959(c)(1), (d) reclassified section
 * 951A, (e) reclassified section 245A(d), (f) section 965(a), (g) section
 * 965(b), (h) section 951A, (i) section 245A(d), (j) section 951(a)(1)(A).
 */
export type PtepGroup = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j";

export const PTEP_GROUPS: readonly PtepGroup[] = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];

/* One line across the groups; a group with no amount is absent. */
export type PtepRow = Partial<Record<PtepGroup, number>>;

/*
 * The stated lines of one part. Each amount is entered with the sign the form
 * prints, as the Schedule J line instructions give it: line 2 (taxes
 * unsuspended) is negative in a PTEP group (irs-5471-inst-2025::sec::line-2a-3::b01);
 * line 3 (PTEP from a lower-tier corporation) positive (::line-4-5::b01); line 4
 * either sign (::line-5a-2::b01); line 7 (this year's inclusions) positive in
 * groups (f) to (j) (::line-8-3::b01); line 9 negative in groups (f) to (j) and
 * positive in groups (a) to (e) (::line-10-3::b01); line 10 positive in group
 * (c) (::line-11-3::b01); lines 1b, 5 and 11 either sign. Lines 1c, 6 and 12
 * and column (k) are the form's arithmetic; line 8 comes from distributions.
 */
export interface PtepAccount {
  beginningBalance?: PtepRow; // 1a
  beginningAdjustments?: PtepRow; // 1b
  unsuspendedTaxes?: PtepRow; // 2
  lowerTierDistributions?: PtepRow; // 3
  nonrecognitionCarryover?: PtepRow; // 4
  adjustmentsBeforeInclusions?: PtepRow; // 5
  reclassifiedFrom959c3?: PtepRow; // 7
  reclassifiedTo959c1?: PtepRow; // 9
  usPropertyReclassified?: PtepRow; // 10
  adjustmentsAfterInclusions?: PtepRow; // 11
}

/*
 * One actual distribution of PTEP from one group (line 8). The amount
 * distributed in the functional currency goes on Part I line 8, and the
 * shareholder's U.S. dollar basis in that PTEP on Part II line 8, both as
 * negative numbers (::line-9-3::b01). The basis is the filer's answer: the
 * method (last in, first out or a pool) is the shareholder's.
 */
export interface PtepDistribution {
  group: PtepGroup;
  /* YYYY-MM-DD: the spot rate of this day translates the distribution (IRC 989(b)(1)). */
  date: string;
  /* Positive. */
  functionalCurrency: number;
  /* Positive. */
  dollarBasis: number;
}

/*
 * Line a: the separate category codes of Form 1118 that can hold PTEP. No
 * Schedule P for the section 951A category or foreign branch category income
 * (::schedule-p::b05); the code "TOTAL" is the engine's own copy.
 */
export type SchedulePCategoryCode = "PAS" | "GEN" | "901j" | "RBT PAS" | "RBT GEN";

export const SCHEDULE_P_CATEGORY_CODES: readonly SchedulePCategoryCode[] = [
  "PAS",
  "GEN",
  "901j",
  "RBT PAS",
  "RBT GEN",
];

/*
 * The section 965(a) inclusion amount and the section 965(c) deduction amount
 * that reduced it (Regs. 1.986(c)-1(b)), in U.S. dollars, from the year of the
 * section 965 inclusion. Asked only when a distribution is out of group (a) or (f).
 */
export interface Section965Reduction {
  inclusionAmount: number;
  deductionAmount: number;
}

/* One Schedule P: one separate category. */
export interface SchedulePCategory {
  code: SchedulePCategoryCode;
  /* Line b, with code 901j: the two-letter country code of the sanctioned country. */
  sanctionedCountry?: string;
  functionalCurrency: PtepAccount; // Part I
  usDollars: PtepAccount; // Part II
  distributions?: PtepDistribution[]; // line 8
  section965?: Section965Reduction;
}

export interface ForeignCorporationSchedulePFactValue {
  categories: SchedulePCategory[];
}

export function makeForeignCorporationSchedulePFactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, SCHEDULE_P_PART);
}

/* Each corporation's Schedule P fact, by the corporation's slug. */
export function getForeignCorporationSchedulePFacts(
  facts: ReadonlyArray<FactRow>,
): Array<{ key: string; slug: string; value: ForeignCorporationSchedulePFactValue }> {
  return getForeignCorporationPartFacts(facts, SCHEDULE_P_PART).map((fact) => ({
    ...fact,
    value: fact.value as ForeignCorporationSchedulePFactValue,
  }));
}
