/*
 * Schedule 1 line 1: the answers about the 2024 return that the State and
 * Local Income Tax Refund Worksheet reads (irs-1040-inst-2025::sec::line-7::b03
 * to b05). The refund itself is Form 1099-G box 2 (governmentPayments.ts). Each
 * answer is a stated amount from the 2024 return; the engine has no 2024 return.
 */

export const STATE_REFUND_KEYS = {
  /*
   * true when the 2024 return itemized deductions and deducted state and local
   * income taxes, not general sales taxes. false: "None of your refund is
   * taxable" (irs-1040-inst-2025::sec::additional-income::b01).
   */
  deductedIncomeTaxes2024: "state_refund.deducted_income_taxes_2024",
  /*
   * true when one of the nine cases of the Exception applies
   * (irs-1040-inst-2025::sec::exception-see-itemized-deduction-re::b02, b03):
   * Pub. 525 figures the taxable part, not the worksheet.
   */
  pub525Case: "state_refund.pub_525_case",
  /* The 2024 Schedule A line 5d: the state and local taxes paid (a number). */
  scheduleALine5d2024: "state_refund.schedule_a_line_5d_2024",
  /* The 2024 Schedule A line 5e: the deduction after the limit (a number). */
  scheduleALine5e2024: "state_refund.schedule_a_line_5e_2024",
  /* The 2024 Schedule A line 17: the total itemized deductions (a number). */
  scheduleALine17_2024: "state_refund.schedule_a_line_17_2024",
  /* The filing status of the 2024 return, one of the FilingStatus values (types.ts). */
  filingStatus2024: "state_refund.filing_status_2024",
  /* Worksheet line 6: how many of the four age and blindness boxes the 2024 return checked (0 to 4). */
  boxesChecked2024: "state_refund.boxes_checked_2024",
  /* A 2024 separate return only: true when the spouse itemized deductions in 2024 (the Note under line 4). */
  spouseItemized2024: "state_refund.spouse_itemized_2024",
} as const;
