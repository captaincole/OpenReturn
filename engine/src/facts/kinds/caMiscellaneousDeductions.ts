/*
 * Schedule CA (540) Part II lines 19–25: the miscellaneous deductions subject to
 * the 2% floor, which federal law suspended and California still allows
 * (ca-540-sched-ca-inst-2025, Line 19 through Line 22). The taxpayer states them.
 */
export const CA_MISC_DEDUCTION_KEYS = {
  /*
   * Line 21, "Other expenses": fees paid to produce or collect investment income
   * or manage investments (advisory, custodial and management fees). Federal
   * Form 4952 line 5 excludes them; FTB 3526 line 5 takes them after the floor.
   */
  investmentFees: "misc_deductions.investment_fees",
  /*
   * Line 19: federal Form 2106 line 10 figured with California amounts, the
   * unreimbursed employee expenses California still allows: "Prepare federal
   * Form 2106 reflecting your employee business expense using California
   * amounts ... Enter the amount from line 10 of federal Form 2106 on line 19"
   * (ca-540-sched-ca-inst-2025::sec::line-19-unreimbursed-employee-expenses::b01).
   * The taxpayer states the result. Absent: none.
   */
  unreimbursedEmployeeExpenses: "misc_deductions.unreimbursed_employee_expenses",
  /*
   * Line 20: "the fees you paid for preparation of your tax return, including
   * fees paid for filing your return electronically"; a card convenience fee
   * goes on line 21 instead
   * (ca-540-sched-ca-inst-2025::sec::line-20-tax-preparation-fees::b01). Absent: none.
   */
  taxPreparationFees: "misc_deductions.tax_preparation_fees",
} as const;
