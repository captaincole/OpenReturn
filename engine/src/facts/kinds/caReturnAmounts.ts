/*
 * Amounts on a California resident return that the taxpayer states and no
 * document the product reads carries (Form 540 lines 73, 91, 98 and 112).
 * Each is recorded only when it applies; no fact means none.
 */

export const CA_RETURN_AMOUNT_KEYS = {
  /*
   * Line 73: "Enter the total of California withholding from Forms 592-B and
   * 593" (ca-540-inst-2025::sec::line-73-withholding-form-592-b-and-or-form-593::b01).
   * The total withheld on all of the taxpayer's Forms 592-B, cents kept; and
   * the same for Forms 593 (real estate withholding).
   */
  withholding592B: "ca_withholding.form_592b",
  withholding593: "ca_withholding.form_593",
  /*
   * Line 98: "Enter on line 98 the amount of line 97 that you want applied to
   * your 2026 estimated tax" (ca-540-inst-2025::sec::line-98-amount-you-want-applied-to-your-2026-estimated-tax::b01).
   * Asked when decisions.refund.refund_full_overpayment_ca is false.
   */
  appliedTo2026EstimatedTax: "ca_return.applied_to_2026_estimated_tax",
  /*
   * Line 112: "Enter on line 112 the amount of interest and penalties"
   * (ca-540-inst-2025::sec::interest-and-penalties::b01) the taxpayer pays with a
   * late return or payment. None stated: the FTB figures them and sends a bill.
   */
  interestAndPenalties: "ca_return.interest_and_penalties",
  /*
   * Line 91: true when the taxpayer estimates the use tax on individual
   * non-business items bought for less than $1,000 each with the Estimated Use
   * Tax Lookup Table (ca-540-inst-2025::sec::estimated-use-tax-lookup-table::b01).
   * use_tax.owed_amount then holds only the use tax figured on the Use Tax
   * Worksheet for the other purchases (worksheet line 3 less line 6), 0 or
   * absent when there are none.
   */
  useTaxLookupTable: "use_tax.estimate_with_lookup_table",
} as const;
