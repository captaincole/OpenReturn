/*
 * Schedule X (California Explanation of Amended Return Changes): what only the
 * taxpayer knows about the ORIGINAL 2025 California return, and why it is
 * amended. The engine computes the corrected return from the other facts; this
 * fact holds the original return's results and the payments made since, which
 * no document the product reads carries. One fact for the return. The taxpayer
 * states each value from the original return and the FTB's notices.
 *
 * This is not amended-return support: the engine has no state in which a
 * return is "the amended one". The decision decisions.scope.must_file_schedule_x
 * says the return is amended; this fact fills the schedule.
 */

/*
 * Part II line 1, "Check all that apply" (the form face; the letters skip "f",
 * ca-540-sched-x-inst-2025::sec::part-ii-reason-s-for-amending::b01).
 */
export const CA_AMENDED_RETURN_REASONS = {
  a: "protective_claim",
  b: "reservation_source_income",
  c: "pass_through_entity",
  d: "federal_audit",
  e: "ftb_audit_contact",
  g: "error_on_original_return",
  h: "credit_adjustment",
  i: "eitc_yctc_fytc",
  j: "disaster_loss",
  k: "military_hr_100",
  l: "informal_claim",
  m: "other",
} as const;

export type CaAmendedReturnReason =
  (typeof CA_AMENDED_RETURN_REASONS)[keyof typeof CA_AMENDED_RETURN_REASONS];

export interface CaAmendedReturnFactValue {
  /*
   * Line 2: "the overpaid tax (refund + amount applied to your estimated tax, if
   * any) from your original tax return" (ca-540-sched-x-inst-2025::sec::line-2-overpaid-tax::b01).
   * The refund the original return claimed (Form 540 line 115, Form 540NR line
   * 125, Form 540 2EZ line 36); 0 when it claimed none. Never the interest
   * received on a refund. An FTB change to it is stated on its own, below.
   */
  originalRefund: number;
  /* Line 2: the original return's amount applied to 2026 estimated tax (Form 540 line 98). Absent: none. */
  originalAppliedToEstimatedTax?: number;
  /*
   * Line 2: "If the FTB changed your original tax return and the result was an
   * additional overpayment of tax, also include the amount" (::line-2-overpaid-tax::b01).
   * Absent: none.
   */
  ftbAdditionalOverpayment?: number;
  /*
   * Line 2 is the overpaid tax "as shown on original tax return or as
   * previously adjusted by the FTB" (the form face,
   * ca-540-sched-x-face-2025::sec::face-part-i::b01): the amount by which the
   * FTB lowered the original overpayment before it refunded or applied it (a
   * credit it disallowed). Line 2 is never below 0. A bill the FTB sent and
   * the taxpayer paid is a payment after filing (line 5), not this. Absent: none.
   */
  ftbOverpaymentReduction?: number;
  /*
   * Line 5: "the amount actually paid with your original tax return"
   * (::line-5-tax-paid-with-original-tax-return::b01); 0 when nothing was paid.
   * Not penalties or interest.
   */
  paidWithOriginalReturn: number;
  /* Line 5: "any additional payments of tax made after the original tax return was filed". Absent: none. */
  paidAfterFiling?: number;
  /*
   * Line 8a: the penalties the taxpayer includes with the payment
   * (::line-8a-penalties::b01). Absent: none; the FTB bills them.
   */
  penaltiesIncluded?: number;
  /*
   * Line 8b: the interest the taxpayer includes with the payment of the
   * additional tax (::line-8b-interest::b01). Absent: none; "the FTB will figure
   * the interest and bill you for it".
   */
  interestIncluded?: number;
  /* Line 10: the part of the line 9 refund to apply to 2026 estimated tax. Absent: none. */
  appliedTo2026EstimatedTax?: number;
  /* Part II line 1: each box to check; at least one. */
  reasons: CaAmendedReturnReason[];
  /*
   * Part II line 2: each change and its reason, and the documents attached
   * (ca-540-sched-x-inst-2025::sec::line-2::b01).
   */
  explanation: string;
}

/* Cade records the fact in this category. */
export const CA_AMENDED_RETURN_CATEGORY = "other";
export const CA_AMENDED_RETURN_KEY = "ca_amended_return.original_return";
