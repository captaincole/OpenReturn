/*
 * California's limit on a credit that comes through a single member LLC that
 * California disregards (R&TC 17039(g)). "The amount of any credit otherwise
 * allowed under this part, including any credit carryover from prior years,
 * that may be applied to reduce the taxpayer's 'net tax' ... shall be limited
 * to an amount equal to the excess of the taxpayer's regular tax ...,
 * determined by including income attributable to the disregarded business
 * entity that generated the credit or credit carryover, over the taxpayer's
 * regular tax ..., determined by excluding the income attributable to that
 * disregarded business entity. A credit shall not be allowed if the
 * taxpayer's regular tax ..., determined by including the income attributable
 * to the disregarded business entity, is less than" the tax without it
 * (ca-rtc-2025::sec::s17039::g-2). "If the amount of a credit allowed ...
 * exceeds the amount allowable under this subdivision in any taxable year,
 * the excess amount may be carried over to subsequent taxable years"
 * (::g-3). Each credit form states the same limit (for example
 * ca-3531-inst-2025::sec::d-limitations::b01) and, for a loss, "the taxpayer
 * may not claim the credit this year but can carry over the credit amount"
 * (ca-3521-inst-2025::sec::d-limitations::b02).
 *
 * DECISION (2026-12-10, facts-5): the engine does not figure the return twice.
 * The taxpayer states the difference, one amount for each LLC, and every
 * California credit form reads the same answer (state/ca/disregardedEntityCredit.ts).
 * A credit form asks it only when one of its credits or carryovers came
 * through a disregarded single member LLC.
 */

/* One disregarded single member LLC that a credit came through. */
export interface CaDisregardedEntityTax {
  /* The LLC's name, as the taxpayer calls it. */
  entityName: string;
  /*
   * The California regular tax figured with the LLC's income, less the
   * regular tax figured without it, in dollars. 0 when the tax with the
   * income is not more than the tax without it (the LLC has a loss or no
   * income).
   */
  taxOnIncome: number;
}

export const CA_DISREGARDED_ENTITY_CREDIT_KEYS = {
  /*
   * A CaDisregardedEntityTax[]: one entry for each disregarded single member
   * LLC that a California credit or credit carryover on this return came
   * through. In the taxpayer's words: "How much more California tax do I pay
   * because of my LLC's income?" A tax preparer figures it as the regular tax
   * (Form 540 line 31) with the LLC's income less the same tax with the LLC's
   * income left out.
   */
  taxOnIncome: "ca_disregarded_entity.tax_on_income",
} as const;
