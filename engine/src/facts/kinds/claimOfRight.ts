/*
 * Schedule 3 line 13b: the credit for a repayment of amounts included in income
 * in an earlier year under a claim of right (section 1341). "If you are
 * claiming a credit for repayment of amounts you included in your income in an
 * earlier year because it appeared you had a right to the income, enter the
 * amount on line 13b. See Pub. 525" (irs-1040-inst-2025::sec::line-13b-2::b01).
 *
 * Pub. 525 Method 2 (irs-pub-525-2025::sec::other-income::b44, ::b45): refigure
 * the earlier year's tax without the repaid amount; the credit is the tax shown
 * on that year's return less the refigured tax. Repaid social security
 * benefits take the same credit (irs-pub-915-2025::sec::repayments-more-than-gross::b03);
 * with more than one earlier year, each amount is the total of those years.
 *
 * Each value is a number the taxpayer states, category "other", except the
 * method, a stated choice. No information return reports them: the earlier
 * year's tax is on that year's return, and the refigured tax is the taxpayer's
 * own figure. "Figure your tax under both methods and compare the results. Use
 * the method (deduction or credit) that results in less tax" (::b44): the
 * engine figures a return once, so the method is the answer of that
 * comparison, and the two taxes are asked only with the credit
 * (schedule-3/QUESTIONS.md).
 */

/* The two methods of Pub. 525: Method 1, the Schedule A line 16 deduction; Method 2, the credit. */
export const CLAIM_OF_RIGHT_METHODS = ["deduction", "credit"] as const;
export type ClaimOfRightMethod = (typeof CLAIM_OF_RIGHT_METHODS)[number];

export const CLAIM_OF_RIGHT_KEYS = {
  /*
   * The total repaid in 2025 of amounts included in income in an earlier year
   * under a claim of right. "Consider the total amount being repaid on the
   * return. Each instance of repayment isn't considered separately"
   * (irs-pub-525-2025::sec::other-income::b44).
   */
  repaid: "claim_of_right.repaid",
  /*
   * "deduction" or "credit" (CLAIM_OF_RIGHT_METHODS): the method that gives
   * less tax, asked for a repayment over $3,000.
   */
  method: "claim_of_right.method",
  /* Method 2 step 3: "the tax shown on your return for the earlier year". */
  earlierYearTax: "claim_of_right.earlier_year_tax",
  /*
   * Method 2 step 2: "Refigure your tax from the earlier year without including
   * in income the amount you repaid in the year of repayment".
   */
  earlierYearTaxRefigured: "claim_of_right.earlier_year_tax_refigured",
} as const;
