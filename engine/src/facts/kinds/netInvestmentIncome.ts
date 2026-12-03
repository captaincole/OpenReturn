/*
 * Form 8960 answers the taxpayer states. No IRS document prints them: each is
 * a number or a choice the taxpayer (or the paid preparer who figures the
 * worksheet) gives. Each is recorded only when the taxpayer states it, except
 * where a comment below says Form 8960 asks for it.
 */
export const NET_INVESTMENT_INCOME_KEYS = {
  /*
   * Line 10, category "investment_income": a number, recorded only when the
   * taxpayer states one. Deductions and modifications properly allocable to
   * net investment income that lines 1–9 leave out
   * (irs-8960-inst-2025::sec::line-10-additional-modifications::b01).
   */
  additionalModifications: "investment_income.niit_additional_modifications",
  /*
   * Line 5c, category "investment_income": the Lines 5a–5d Worksheet line 3(d),
   * signed (a lower gain for NIIT is negative). The adjustment for the sale of
   * an interest in a partnership or S corporation in whose trade or business
   * the taxpayer materially participated, figured under Proposed Regulations
   * section 1.1411-7 (irs-8960-inst-2025::sec::line-5c-adjustment-from-disposition-of::b01,
   * ::disposition-of-partnership-interest-or::b01). Recorded only when stated.
   */
  partnershipDispositionAdjustment: "investment_income.niit_partnership_disposition_adjustment",
  /*
   * Line 5b, category "investment_income": the net gain this year from selling
   * employer securities that is attributable to their net unrealized
   * appreciation (NUA, section 402(e)(4)) when a qualified plan distributed
   * them, a positive number. It is "a
   * distribution within the meaning of section 1411(c)(5) and isn't included
   * in NII"; appreciation after the distribution is NII
   * (irs-8960-inst-2025::sec::line-5b-net-gain-or-loss-from-disposition-of::b03;
   * the Lines 5a–5d Worksheet line 2(e), ::b06). Form 8960 asks for it while
   * a Form 1099-R shows NUA in box 6 (0 when none of the shares was sold);
   * for shares distributed in an earlier year, recorded when stated.
   */
  nuaGain: "investment_income.niit_nua_gain",
  /*
   * Line 7, category "investment_income": the other modifications the
   * taxpayer states, signed: a section 1411 NOL (negative), self-charged
   * interest (negative), section 404(k) dividends on line 2 (negative), a
   * deduction recovery from the Line 7 worksheet, substitute payments, a
   * casualty loss (negative) (irs-8960-inst-2025::sec::line-7-other-modifications-to-investment-income::b01,
   * ::b02, ::b03). Not a Form 8814 amount and not a K-1 box 14 code H amount:
   * the engine adds those itself. Recorded only when stated.
   */
  otherModifications: "investment_income.niit_other_modifications",
  /*
   * Line 13, category "investment_income": the change to MAGI that the trust or
   * estate indicated for a negative Schedule K-1 (Form 1041) box 14 code H
   * amount, signed (irs-8960-inst-2025::sec::line-7-other-modifications-to-investment-income::b04).
   * Form 8960 asks for it while a code H amount is below 0; 0 when the trust
   * indicated none.
   */
  trustMagiAdjustment: "investment_income.niit_trust_magi_adjustment",
  /*
   * Lines 6 and 13, category "investment_income": the part of this year's
   * distributions from QEFs without a section 1.1411-10(g) election that
   * comes out of section 1293(a) inclusions of earlier tax years that began
   * after December 31, 2012, a number in U.S. dollars. Such a distribution is
   * not a dividend for income tax (section 1293(c)) but is one for the NIIT,
   * and it raises MAGI (Regulations section 1.1411-10(c)(1)(i)(A), (e)(1)(i);
   * irs-8960-inst-2025::sec::line-6-adjustments-to-investment-income-for::b04).
   * The part out of this year's inclusions comes first, and the engine figures
   * it (Form 8621 lines 6c and 7c). Form 8960 asks for this answer while a
   * QEF's distributions are larger than its inclusions of the year; 0 when
   * none of the rest comes out of such inclusions (earlier inclusions taken
   * into account as NII by any holder do not count, ::c-1-i-A-2).
   */
  qefEarlierInclusionDistributions: "investment_income.niit_qef_earlier_inclusion_distributions",
  /*
   * Line 9c, category "investment_income": miscellaneous investment expenses
   * that are still allowed in figuring taxable income, a number. Most are not
   * ("Miscellaneous investment expenses are generally no longer deductible",
   * irs-8960-inst-2025::sec::line-9c-miscellaneous-investment-expenses::b01).
   * Recorded only when stated.
   */
  allowedMiscInvestmentExpenses: "investment_income.niit_allowed_misc_investment_expenses",
  /*
   * The header box, category "foreign": a section 1.1411-10(g)
   * election in effect for the stock of the controlled foreign corporations on
   * this return, true or false
   * (irs-8960-inst-2025::sec::disposition-of-partnership-interest-or::b03).
   * Absent means none, the default. A QEF's election is on its PFIC fund fact.
   */
  cfcSection1411gElection: "foreign.niit_cfc_section_1411_10g_election",
  /*
   * The couple's election to file jointly with a nonresident alien spouse,
   * category "filing_status": "section_6013g" (a nonresident alien married to
   * a U.S. citizen or resident at the end of the year) or "section_6013h" (one
   * spouse was a nonresident alien at the beginning of the year and both are
   * residents at the end) (irs-8960-inst-2025::sec::election-to-file-jointly-with-nonresident::b01).
   * Recorded only for such a couple.
   */
  nonresidentSpouseElection: "filing_status.nonresident_spouse_joint_election",
  /*
   * Category "filing_status", true or false: the couple also applies that
   * election for the NIIT (the box on Form 8960). Form 8960 asks for it while
   * the election above is stated on a joint return. False: "the U.S. citizen
   * or resident spouse figures his or her NII and MAGI separately and uses the
   * applicable threshold for married filing separately ($125,000)"
   * (::election-to-file-jointly-with-nonresident::b04).
   */
  jointElectionAppliedForNiit: "filing_status.niit_applies_joint_return_election",
} as const;

export type NonresidentSpouseElection = "section_6013g" | "section_6013h";

export const isNonresidentSpouseElection = (value: unknown): value is NonresidentSpouseElection =>
  value === "section_6013g" || value === "section_6013h";
