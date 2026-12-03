/*
 * FTB 3461 answers from last year's California return. California treats a
 * disallowed excess business loss as an excess business loss carryover, not an
 * NOL carryover (ca-3461-inst-2025::sec::a-purpose::b01), so the 2025 form
 * needs two amounts that no 2025 document prints. Each is a positive number,
 * category "other". Cade records them when FTB 3461 files: 0 is an answer.
 */
export const CA_BUSINESS_LOSS_LIMIT_KEYS = {
  /*
   * Line 14b: "Enter the amount from line 16 of your 2024 form FTB 3461"
   * (ca-3461-inst-2025::sec::line-14b::b01), the excess business losses carried
   * over from 2019 through 2024, as a positive amount. The form prints it as a
   * negative number. Asked when the form files; a carryover above 0 files the
   * form by itself.
   */
  priorYearCarryover: "ca_business_loss_limit.prior_year_carryover",
  /*
   * Line 17: "the excess business loss adjustment amount included as income in
   * prior years from Schedule CA (540 or 540NR) or other applicable forms"
   * (ca-3461-inst-2025::sec::line-17::b01), a positive amount. Asked when the
   * carryover is above 0.
   */
  priorYearAdjustmentsIncluded: "ca_business_loss_limit.prior_year_adjustments_included",
  /*
   * Line 3's business part for California: the net gain or loss, on the
   * California return, from capital assets of the taxpayer's trades or
   * businesses (the federal answer business_loss_limit.business_capital_gain,
   * with California's basis). A loss is negative. Asked when FTB 3461 files,
   * Schedule D (540) files (a California capital difference) and the federal
   * answer is stated: with no Schedule D (540), California's capital amounts
   * are the federal ones (ca-540-sched-d-inst-2025::sec::purpose::b01).
   * Question: "Your California capital gains differ from the federal ones.
   * What was the net gain or loss, for California, from the sales of capital
   * assets a business of yours owned or used?" The taxpayer looks at the
   * Schedule D (540) rows for those assets and the business K-1s.
   */
  businessCapitalGain: "ca_business_loss_limit.business_capital_gain",
  /*
   * Line 8: "any other trade or business income, gain, or loss not reported
   * on line 1 through line 6 that you reported on your tax return"
   * (ca-3461-inst-2025::sec::line-8::b01), at its amount on the California
   * return (Schedule CA line 8, column A less column B plus column C). A loss
   * is negative. Asked when FTB 3461 files and the federal answer
   * (business_loss_limit.other_business_income) is stated; with no federal
   * answer it is stated only for a business amount that only California
   * taxes.
   * Question: "The business income you named on Schedule 1 line 8: how much
   * of it is on your California return, after any Schedule CA line 8
   * adjustment?" The taxpayer looks at Schedule CA line 8, columns B and C.
   */
  otherBusinessIncome: "ca_business_loss_limit.other_business_income",
} as const;
